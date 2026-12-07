/**
 * Enterprise replication destinations: REPLICATE TO on CREATE TABLE and
 * CREATE MATERIALIZED VIEW, SET REPLICATION, CREATE REMOTE TABLE,
 * RESTORE TABLE, and BACKUP TABLE / BACKUP DATABASE TO default.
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
      replicateTo: ["default", "archive"],
    })
  })

  it("REPLICATE TO NONE is an empty list", () => {
    const stmt = ok(`${TABLE} REPLICATE TO NONE`) as AST.CreateTableStatement
    expect(stmt.replicateTo).toEqual([])
    expect(toSql(stmt)).toBe(`${TABLE} REPLICATE TO NONE`)
  })

  it("accepts quoted names", () => {
    const stmt = ok(`${TABLE} REPLICATE TO ('archive', "central")`)
    expect(stmt).toMatchObject({ replicateTo: ["archive", "central"] })
  })

  it("comes before or after OWNED BY", () => {
    for (const sql of [
      `${TABLE} REPLICATE TO (archive) OWNED BY analysts`,
      `${TABLE} OWNED BY analysts REPLICATE TO (archive)`,
    ]) {
      expect(ok(sql)).toMatchObject({
        ownedBy: "analysts",
        replicateTo: ["archive"],
      })
    }
  })

  it("works with CREATE TABLE AS and LIKE", () => {
    expect(
      ok(
        "CREATE TABLE ctas AS (SELECT * FROM src) TIMESTAMP(ts) PARTITION BY DAY REPLICATE TO (central)",
      ),
    ).toMatchObject({ replicateTo: ["central"] })
    expect(
      ok("CREATE TABLE copy (LIKE src) REPLICATE TO (archive)"),
    ).toMatchObject({ like: { parts: ["src"] }, replicateTo: ["archive"] })
  })

  it("names destinations on CREATE MATERIALIZED VIEW", () => {
    const stmt = ok(
      "CREATE MATERIALIZED VIEW mv AS (SELECT ts, max(price) FROM trades SAMPLE BY 1h) PARTITION BY DAY REPLICATE TO (central, archive) OWNED BY analysts",
    )
    expect(stmt).toMatchObject({
      type: "createMaterializedView",
      ownedBy: "analysts",
      replicateTo: ["central", "archive"],
    })
  })

  it("ends an EXPIRE ROWS WHEN predicate", () => {
    const stmt = ok(
      "CREATE MATERIALIZED VIEW mv AS (SELECT * FROM trades) PARTITION BY DAY EXPIRE ROWS WHEN ts < now() REPLICATE TO NONE",
    ) as AST.CreateMaterializedViewStatement
    expect(stmt.expireRows).toBeDefined()
    expect(stmt.replicateTo).toEqual([])
  })

  it("rejects malformed clauses", () => {
    fails(`${TABLE} REPLICATE archive`)
    fails(`${TABLE} REPLICATE TO archive`)
    fails(`${TABLE} REPLICATE TO ()`)
    fails(`${TABLE} REPLICATE TO (archive,)`)
    fails(`${TABLE} REPLICATE TO (archive central)`)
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
  })

  it("on a materialized view", () => {
    expect(
      ok("ALTER MATERIALIZED VIEW mv SET REPLICATION TO (archive)"),
    ).toMatchObject({
      type: "alterMaterializedView",
      action: { actionType: "setReplication", destinations: ["archive"] },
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
    ).toMatchObject({ atTxn: 12345, replicateTo: [] })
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
})

describe("new keywords stay identifiers", () => {
  it("as table and column names", () => {
    ok("SELECT replicate, replication, restore FROM replication")
    ok(
      "CREATE TABLE restore (replicate INT, ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY",
    )
    ok("INSERT INTO replicate VALUES (1)")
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
    "CREATE MATERIALIZED VIEW mv AS (SELECT ts, max(price) FROM trades SAMPLE BY 1h) PARTITION BY DAY REPLICATE TO (archive)",
    "ALTER TABLE trades SET REPLICATION TO (archive)",
    "ALTER TABLE trades SET REPLICATION TO NONE",
    "ALTER MATERIALIZED VIEW mv SET REPLICATION TO (default, archive)",
    "CREATE REMOTE TABLE IF NOT EXISTS edge1_sensor FROM edge1 TABLE 'sensor' STORAGE POLICY(TO PARQUET 7d, DROP LOCAL 90d)",
    "RESTORE TABLE trades FROM archive AT '2026-12-01T13:59:00Z' AS trades_1359",
    "RESTORE TABLE trades FROM archive AT TXN 12345 AS trades_check REPLICATE TO (default, archive)",
    "RESTORE TABLE 'trades~3' FROM default AS trades_old",
    "BACKUP DATABASE TO default",
    "BACKUP TABLE trades, audit_log TO archive",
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
    expect(getNextValidTokens("ALTER TABLE t SET ")).toContain("Replication")
    expect(getNextValidTokens("ALTER MATERIALIZED VIEW mv SET ")).toContain(
      "Replication",
    )
    expect(getNextValidTokens("CREATE ")).toContain("Remote")
    expect(getNextValidTokens("CREATE REMOTE TABLE r FROM edge1 ")).toContain(
      "Table",
    )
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
  })
})
