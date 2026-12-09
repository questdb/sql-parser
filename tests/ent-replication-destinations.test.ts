/**
 * Enterprise replication destinations: REPLICATE TO [WITHOUT HA] on
 * CREATE TABLE and CREATE MATERIALIZED VIEW, SET REPLICATION,
 * CREATE REMOTE TABLE, ALTER TABLE RESUME REMOTE, RESTORE TABLE, and
 * BACKUP TABLE / BACKUP DATABASE TO default / BACKUP FORGET INSTANCE.
 */

import { describe, it, expect } from "vitest"
import { parseToAst, getNextValidTokens } from "../src/index"
import { toSql } from "../src/parser/toSql"
import type * as AST from "../src/parser/ast"

const ok = (sql: string) => {
  const result = parseToAst(sql)
  expect(result.errors).toEqual([])
  expect(result.ast).toHaveLength(1)
  return result.ast[0]
}

const fails = (sql: string) => {
  expect(parseToAst(sql).errors.length).toBeGreaterThan(0)
}

const TABLE = "CREATE TABLE t (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY"

describe("REPLICATE TO", () => {
  it("names destinations on CREATE TABLE", () => {
    const stmt = ok(`${TABLE} WAL REPLICATE TO (default, archive)`)
    expect(stmt).toMatchObject({
      type: "createTable",
      wal: true,
      replicateTo: { destinations: ["default", "archive"] },
    })
  })

  it("REPLICATE TO NONE is an empty list", () => {
    const stmt = ok(`${TABLE} REPLICATE TO NONE`) as AST.CreateTableStatement
    expect(stmt.replicateTo).toEqual({ destinations: [] })
    expect(toSql(stmt)).toBe(`${TABLE} REPLICATE TO NONE`)
  })

  it("WITHOUT HA after a list", () => {
    const stmt = ok(
      `${TABLE} REPLICATE TO (archive) WITHOUT HA`,
    ) as AST.CreateTableStatement
    expect(stmt.replicateTo).toEqual({
      destinations: ["archive"],
      withoutHa: true,
    })
    expect(toSql(stmt)).toBe(`${TABLE} REPLICATE TO (archive) WITHOUT HA`)
    expect(
      ok(`${TABLE} REPLICATE TO (archive) without ha OWNED BY analysts`),
    ).toMatchObject({
      ownedBy: "analysts",
      replicateTo: { destinations: ["archive"], withoutHa: true },
    })
  })

  it("accepts quoted names", () => {
    const stmt = ok(`${TABLE} REPLICATE TO ('archive', "central")`)
    expect(stmt).toMatchObject({
      replicateTo: { destinations: ["archive", "central"] },
    })
  })

  it("comes before or after OWNED BY", () => {
    for (const sql of [
      `${TABLE} REPLICATE TO (archive) OWNED BY analysts`,
      `${TABLE} OWNED BY analysts REPLICATE TO (archive)`,
    ]) {
      expect(ok(sql)).toMatchObject({
        ownedBy: "analysts",
        replicateTo: { destinations: ["archive"] },
      })
    }
  })

  it("works with CREATE TABLE AS and LIKE", () => {
    expect(
      ok(
        "CREATE TABLE ctas AS (SELECT * FROM src) TIMESTAMP(ts) PARTITION BY DAY REPLICATE TO (central)",
      ),
    ).toMatchObject({ replicateTo: { destinations: ["central"] } })
    expect(
      ok("CREATE TABLE copy (LIKE src) REPLICATE TO (archive) WITHOUT HA"),
    ).toMatchObject({
      like: { parts: ["src"] },
      replicateTo: { destinations: ["archive"], withoutHa: true },
    })
  })

  it("names destinations on CREATE MATERIALIZED VIEW", () => {
    const stmt = ok(
      "CREATE MATERIALIZED VIEW mv AS (SELECT ts, max(price) FROM trades SAMPLE BY 1h) PARTITION BY DAY REPLICATE TO (central, archive) OWNED BY analysts",
    )
    expect(stmt).toMatchObject({
      type: "createMaterializedView",
      ownedBy: "analysts",
      replicateTo: { destinations: ["central", "archive"] },
    })
    expect(
      ok(
        "CREATE MATERIALIZED VIEW mv AS (SELECT ts, max(price) FROM trades SAMPLE BY 1h) PARTITION BY DAY REPLICATE TO (archive) WITHOUT HA",
      ),
    ).toMatchObject({
      replicateTo: { destinations: ["archive"], withoutHa: true },
    })
  })

  it("ends an EXPIRE ROWS WHEN predicate", () => {
    const stmt = ok(
      "CREATE MATERIALIZED VIEW mv AS (SELECT * FROM trades) PARTITION BY DAY EXPIRE ROWS WHEN ts < now() REPLICATE TO NONE",
    ) as AST.CreateMaterializedViewStatement
    expect(stmt.expireRows).toBeDefined()
    expect(stmt.replicateTo).toEqual({ destinations: [] })
  })

  it("rejects malformed clauses", () => {
    fails(`${TABLE} REPLICATE archive`)
    fails(`${TABLE} REPLICATE TO archive`)
    fails(`${TABLE} REPLICATE TO ()`)
    fails(`${TABLE} REPLICATE TO (archive,)`)
    fails(`${TABLE} REPLICATE TO (archive central)`)
    fails(`${TABLE} REPLICATE TO (archive) WITHOUT`)
    fails(`${TABLE} REPLICATE TO (archive) WITHOUT REPLICATION`)
  })

  it("NONE takes no WITHOUT HA", () => {
    // The words start a statement of their own, an implicit SELECT
    const r = parseToAst(`${TABLE} REPLICATE TO NONE WITHOUT HA`)
    expect(r.ast[0]).toMatchObject({ replicateTo: { destinations: [] } })
    expect(r.ast[0]).not.toHaveProperty("replicateTo.withoutHa")
    expect(r.ast).toHaveLength(2)
  })
})

describe("SET REPLICATION", () => {
  it("on a table", () => {
    expect(
      ok("ALTER TABLE trades SET REPLICATION TO (default, archive)"),
    ).toMatchObject({
      type: "alterTable",
      action: {
        actionType: "setReplication",
        destinations: ["default", "archive"],
      },
    })
    expect(ok("ALTER TABLE trades SET REPLICATION TO NONE")).toMatchObject({
      action: { actionType: "setReplication", destinations: [] },
    })
    expect(
      ok("ALTER TABLE trades SET REPLICATION TO (archive) WITHOUT HA"),
    ).toMatchObject({
      action: {
        actionType: "setReplication",
        destinations: ["archive"],
        withoutHa: true,
      },
    })
  })

  it("on a materialized view", () => {
    expect(
      ok("ALTER MATERIALIZED VIEW mv SET REPLICATION TO (archive)"),
    ).toMatchObject({
      type: "alterMaterializedView",
      action: { actionType: "setReplication", destinations: ["archive"] },
    })
    expect(
      ok("ALTER MATERIALIZED VIEW mv SET REPLICATION TO (archive) WITHOUT HA"),
    ).toMatchObject({
      action: { destinations: ["archive"], withoutHa: true },
    })
  })

  it("needs TO and a list or NONE", () => {
    fails("ALTER TABLE t SET REPLICATION (archive)")
    fails("ALTER TABLE t SET REPLICATION TO archive")
  })
})

describe("CREATE REMOTE TABLE", () => {
  it("parses source, source table and storage policy", () => {
    const stmt = ok(
      "CREATE REMOTE TABLE edge1_sensor FROM edge1 TABLE 'sensor' STORAGE POLICY(TO PARQUET 7d, DROP LOCAL 90d)",
    ) as AST.CreateRemoteTableStatement
    expect(stmt).toMatchObject({
      type: "createRemoteTable",
      table: { parts: ["edge1_sensor"] },
      source: "edge1",
      sourceTable: "sensor",
      storagePolicy: { type: "storagePolicy" },
    })
    expect(stmt.ifNotExists).toBeUndefined()
  })

  it("IF NOT EXISTS and a table directory", () => {
    expect(
      ok("CREATE REMOTE TABLE IF NOT EXISTS r FROM edge1 TABLE 'sensor~12'"),
    ).toMatchObject({ ifNotExists: true, sourceTable: "sensor~12" })
  })

  it("OWNED BY before or after STORAGE POLICY", () => {
    for (const sql of [
      "CREATE REMOTE TABLE r FROM edge1 TABLE 'sensor' STORAGE POLICY(TO PARQUET 7d) OWNED BY analysts",
      "CREATE REMOTE TABLE r FROM edge1 TABLE 'sensor' OWNED BY analysts STORAGE POLICY(TO PARQUET 7d)",
    ]) {
      expect(ok(sql)).toMatchObject({
        source: "edge1",
        storagePolicy: { type: "storagePolicy" },
        ownedBy: "analysts",
      })
    }
    expect(
      ok("CREATE REMOTE TABLE r FROM edge1 TABLE 'sensor' OWNED BY 'analysts'"),
    ).toMatchObject({ ownedBy: "analysts" })
  })

  it("a quote in the source table name", () => {
    const sql = "CREATE REMOTE TABLE r FROM edge1 TABLE 'o''brien'"
    const stmt = ok(sql)
    expect(stmt).toMatchObject({ sourceTable: "o'brien" })
    expect(toSql(stmt)).toBe(sql)
  })

  it("parses the statement SHOW CREATE TABLE prints", () => {
    ok(
      "CREATE REMOTE TABLE 'edge1_sensor' FROM edge1 TABLE 'sensor'\nSTORAGE POLICY(TO PARQUET 1 WEEK, DROP LOCAL 60 DAYS);",
    )
  })

  it("takes no columns, and the source table as a string", () => {
    fails("CREATE REMOTE TABLE r (x INT) FROM edge1 TABLE 'sensor'")
    fails("CREATE REMOTE TABLE r FROM edge1 TABLE sensor")
    fails("CREATE REMOTE TABLE r FROM edge1")
  })
})

describe("RESTORE TABLE", () => {
  it("latest position", () => {
    expect(ok("RESTORE TABLE trades FROM archive AS trades_copy")).toEqual({
      type: "restoreTable",
      table: { type: "qualifiedName", parts: ["trades"] },
      from: "archive",
      as: { type: "qualifiedName", parts: ["trades_copy"] },
    })
  })

  it("AT TXN and REPLICATE TO NONE", () => {
    expect(
      ok(
        "RESTORE TABLE trades FROM archive AT TXN 12345 AS trades_check REPLICATE TO NONE",
      ),
    ).toMatchObject({ atTxn: 12345, replicateTo: { destinations: [] } })
  })

  it("REPLICATE TO ... WITHOUT HA and OWNED BY, in either order", () => {
    for (const sql of [
      "RESTORE TABLE trades FROM archive AS trades_copy REPLICATE TO (archive) WITHOUT HA OWNED BY analysts",
      "RESTORE TABLE trades FROM archive AS trades_copy OWNED BY analysts REPLICATE TO (archive) WITHOUT HA",
    ]) {
      expect(ok(sql)).toMatchObject({
        from: "archive",
        as: { parts: ["trades_copy"] },
        replicateTo: { destinations: ["archive"], withoutHa: true },
        ownedBy: "analysts",
      })
    }
  })

  it("AT a timestamp", () => {
    const stmt = ok(
      "RESTORE TABLE trades FROM archive AT '2026-12-01T13:59:00Z' AS trades_1359",
    ) as AST.RestoreTableStatement
    expect(stmt.atTimestamp).toBe("2026-12-01T13:59:00Z")
    expect(stmt.atTxn).toBeUndefined()
  })

  it("a table directory stays a string literal", () => {
    const sql =
      "RESTORE TABLE 'trades~3' FROM default AT TXN 12345 AS trades_old"
    const stmt = ok(sql)
    expect(stmt).toMatchObject({ table: { parts: ["trades~3"] } })
    expect(toSql(stmt)).toBe(sql)
  })

  it("rejects incomplete statements", () => {
    fails("RESTORE TABLE t FROM archive")
    fails("RESTORE TABLE t AS t2")
    fails("RESTORE TABLE t FROM archive AT 5 AS t2")
    fails("RESTORE TABLE t FROM archive AT TXN AS t2")
    fails("RESTORE TABLE t FROM archive AS t2 OWNED analysts")
  })
})

describe("ALTER TABLE RESUME REMOTE", () => {
  it("continues where the table stopped", () => {
    expect(
      ok("ALTER TABLE edge1_sensor RESUME REMOTE FROM TABLE 'sensor'"),
    ).toMatchObject({
      type: "alterTable",
      table: { parts: ["edge1_sensor"] },
      action: { actionType: "resumeRemote", sourceTable: "sensor" },
    })
  })

  it("names another source", () => {
    const stmt = ok(
      "ALTER TABLE edge1_sensor RESUME REMOTE FROM edge2 TABLE 'sensor~7'",
    ) as AST.AlterTableStatement
    expect(stmt.action).toEqual({
      actionType: "resumeRemote",
      source: "edge2",
      sourceTable: "sensor~7",
    })
  })

  it("AT a timestamp, FROM LATEST or FROM BACKUP", () => {
    expect(
      ok(
        "ALTER TABLE r RESUME REMOTE FROM TABLE 'sensor' AT '2026-12-08T00:00:00Z'",
      ),
    ).toMatchObject({ action: { atTimestamp: "2026-12-08T00:00:00Z" } })
    expect(
      ok("ALTER TABLE r RESUME REMOTE FROM edge1 TABLE 'sensor' FROM LATEST"),
    ).toMatchObject({ action: { source: "edge1", from: "latest" } })
    expect(
      ok("ALTER TABLE r RESUME REMOTE FROM TABLE 'sensor' FROM BACKUP"),
    ).toMatchObject({ action: { from: "backup" } })
  })

  it("RESUME WAL is unchanged", () => {
    expect(ok("ALTER TABLE t RESUME WAL FROM TXN 5")).toMatchObject({
      action: { actionType: "resumeWal", fromTxn: 5 },
    })
  })

  it("rejects malformed statements", () => {
    fails("ALTER TABLE r RESUME REMOTE")
    fails("ALTER TABLE r RESUME REMOTE FROM edge1")
    fails("ALTER TABLE r RESUME REMOTE TABLE 'sensor'")
    fails("ALTER TABLE r RESUME REMOTE FROM TABLE sensor")
    fails("ALTER TABLE r RESUME REMOTE FROM edge1 'sensor'")
    fails("ALTER TABLE r RESUME REMOTE FROM TABLE 'sensor' FROM EARLIEST")
    fails("ALTER TABLE r RESUME REMOTE FROM TABLE 'sensor' AT 5")
    fails(
      "ALTER TABLE r RESUME REMOTE FROM TABLE 'sensor' FROM LATEST FROM BACKUP",
    )
  })
})

describe("BACKUP", () => {
  it("BACKUP DATABASE TO default", () => {
    expect(ok("BACKUP DATABASE")).toEqual({
      type: "backup",
      action: "database",
    })
    expect(ok("BACKUP DATABASE TO default")).toEqual({
      type: "backup",
      action: "database",
      to: "default",
    })
    fails("BACKUP DATABASE TO archive")
  })

  it("BACKUP TABLE with several tables and a location", () => {
    expect(ok('BACKUP TABLE t_archive, "t_plain", t_both TO archive')).toEqual({
      type: "backup",
      action: "table",
      tables: [
        { type: "qualifiedName", parts: ["t_archive"] },
        { type: "qualifiedName", parts: ["t_plain"] },
        { type: "qualifiedName", parts: ["t_both"] },
      ],
      to: "archive",
    })
    expect(ok("BACKUP TABLE trades")).toMatchObject({
      tables: [{ parts: ["trades"] }],
    })
    fails("BACKUP TABLE t_default,")
  })

  it("BACKUP FORGET INSTANCE", () => {
    expect(ok("BACKUP FORGET INSTANCE 'door-echo-yoyo'")).toEqual({
      type: "backup",
      action: "forgetInstance",
      instanceName: "door-echo-yoyo",
    })
    expect(ok("BACKUP FORGET INSTANCE 'replica-3' FROM archive")).toEqual({
      type: "backup",
      action: "forgetInstance",
      instanceName: "replica-3",
      from: "archive",
    })
    fails("BACKUP FORGET INSTANCE replica_3")
    fails("BACKUP FORGET 'replica-3'")
    fails("BACKUP FORGET INSTANCE 'replica-3' FROM")
  })
})

describe("new keywords stay identifiers", () => {
  it("as table and column names", () => {
    ok("SELECT replicate, replication, restore FROM replication")
    ok(
      "CREATE TABLE restore (replicate INT, ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY",
    )
    ok("INSERT INTO replicate VALUES (1)")
    ok("SELECT without, ha, forget, instance FROM instance")
    ok(
      "CREATE TABLE ha (without INT, forget INT, instance SYMBOL, ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY",
    )
    ok("SELECT x ha FROM t")
  })

  it("RESTORE alone is an implicit SELECT", () => {
    expect(ok("restore")).toMatchObject({ type: "select", implicit: true })
  })

  it("a location named source", () => {
    expect(ok("create remote table r_t from source table 't'")).toMatchObject({
      source: "source",
      sourceTable: "t",
    })
  })
})

describe("round trip", () => {
  const queries = [
    `${TABLE} REPLICATE TO (default, archive)`,
    `${TABLE} OWNED BY analysts REPLICATE TO NONE`,
    `${TABLE} REPLICATE TO (archive) WITHOUT HA`,
    "CREATE MATERIALIZED VIEW mv AS (SELECT ts, max(price) FROM trades SAMPLE BY 1h) PARTITION BY DAY REPLICATE TO (archive)",
    "ALTER TABLE trades SET REPLICATION TO (archive)",
    "ALTER TABLE trades SET REPLICATION TO NONE",
    "ALTER TABLE trades SET REPLICATION TO (archive) WITHOUT HA",
    "ALTER MATERIALIZED VIEW mv SET REPLICATION TO (default, archive)",
    "ALTER MATERIALIZED VIEW mv SET REPLICATION TO (archive) WITHOUT HA",
    "CREATE REMOTE TABLE IF NOT EXISTS edge1_sensor FROM edge1 TABLE 'sensor' STORAGE POLICY(TO PARQUET 7d, DROP LOCAL 90d)",
    "CREATE REMOTE TABLE edge1_sensor FROM edge1 TABLE 'sensor' OWNED BY analysts",
    "ALTER TABLE edge1_sensor RESUME REMOTE FROM TABLE 'sensor'",
    "ALTER TABLE edge1_sensor RESUME REMOTE FROM edge2 TABLE 'sensor' AT '2026-12-08T00:00:00Z'",
    "ALTER TABLE edge1_sensor RESUME REMOTE FROM TABLE 'sensor' FROM LATEST",
    "ALTER TABLE edge1_sensor RESUME REMOTE FROM TABLE 'sensor' FROM BACKUP",
    "RESTORE TABLE trades FROM archive AT '2026-12-01T13:59:00Z' AS trades_1359",
    "RESTORE TABLE trades FROM archive AT TXN 12345 AS trades_check REPLICATE TO (default, archive)",
    "RESTORE TABLE 'trades~3' FROM default AS trades_old",
    "RESTORE TABLE sensor FROM edge1 AS sensor_copy REPLICATE TO (archive) WITHOUT HA OWNED BY analysts",
    "BACKUP DATABASE TO default",
    "BACKUP TABLE trades, audit_log TO archive",
    "BACKUP FORGET INSTANCE 'door-echo-yoyo'",
    "BACKUP FORGET INSTANCE 'replica-3' FROM archive",
  ]
  for (const query of queries) {
    it(`round-trips: ${query.slice(0, 64)}`, () => {
      const r = parseToAst(query)
      expect(r.errors, JSON.stringify(r.errors)).toHaveLength(0)
      const r2 = parseToAst(toSql(r.ast[0]))
      expect(r2.errors).toHaveLength(0)
      expect(r2.ast[0]).toEqual(r.ast[0])
    })
  }
})

describe("autocomplete", () => {
  it("offers the new clauses and statements", () => {
    expect(getNextValidTokens(`${TABLE} `)).toContain("Replicate")
    expect(getNextValidTokens(`${TABLE} REPLICATE `)).toContain("To")
    expect(getNextValidTokens(`${TABLE} REPLICATE TO `)).toContain("None")
    expect(getNextValidTokens(`${TABLE} REPLICATE TO (archive) `)).toContain(
      "Without",
    )
    expect(
      getNextValidTokens(`${TABLE} REPLICATE TO (archive) WITHOUT `),
    ).toEqual(["Ha"])
    expect(getNextValidTokens("ALTER TABLE t SET ")).toContain("Replication")
    expect(getNextValidTokens("ALTER MATERIALIZED VIEW mv SET ")).toContain(
      "Replication",
    )
    expect(getNextValidTokens("CREATE ")).toContain("Remote")
    expect(getNextValidTokens("CREATE REMOTE TABLE r FROM edge1 ")).toContain(
      "Table",
    )
    expect(
      getNextValidTokens("CREATE REMOTE TABLE r FROM edge1 TABLE 's' "),
    ).toEqual(expect.arrayContaining(["Storage", "Owned"]))
    expect(getNextValidTokens("ALTER TABLE t RESUME ")).toEqual(
      expect.arrayContaining(["Remote", "Wal"]),
    )
    expect(getNextValidTokens("ALTER TABLE t RESUME REMOTE ")).toEqual(["From"])
    expect(
      getNextValidTokens("ALTER TABLE t RESUME REMOTE FROM TABLE 's' "),
    ).toEqual(expect.arrayContaining(["At", "From"]))
    expect(
      getNextValidTokens("ALTER TABLE t RESUME REMOTE FROM TABLE 's' FROM "),
    ).toEqual(expect.arrayContaining(["Latest", "Backup"]))
    expect(getNextValidTokens("")).toContain("Restore")
    expect(getNextValidTokens("RESTORE TABLE t FROM archive ")).toEqual(
      expect.arrayContaining(["At", "As"]),
    )
    expect(getNextValidTokens("RESTORE TABLE t FROM archive AT ")).toContain(
      "Txn",
    )
    expect(getNextValidTokens("BACKUP DATABASE ")).toContain("To")
    expect(getNextValidTokens("BACKUP DATABASE TO ")).toContain("Default")
    expect(getNextValidTokens("BACKUP TABLE t ")).toContain("To")
    expect(getNextValidTokens("BACKUP ")).toContain("Forget")
    expect(getNextValidTokens("BACKUP FORGET ")).toEqual(["Instance"])
    expect(getNextValidTokens("BACKUP FORGET INSTANCE 'replica-3' ")).toContain(
      "From",
    )
    expect(getNextValidTokens("RESTORE TABLE t FROM a AS t2 ")).toEqual(
      expect.arrayContaining(["Replicate", "Owned"]),
    )
  })
})
