import { describe, it, expect } from "vitest"
import { parseToAst, toSql, parse } from "../src/index"
import type * as AST from "../src/parser/ast"

describe("QuestDB Parser", () => {
  describe("parseToAst", () => {
    it("should parse a simple SELECT statement", () => {
      const result = parseToAst("SELECT * FROM trades")

      expect(result.errors).toHaveLength(0)
      expect(result.ast).toHaveLength(1)
      expect(result.ast[0].type).toBe("select")
    })

    it("should accept a trailing comma in the select list", () => {
      const result = parseToAst(
        "SELECT avg(price) avg1, avg(price) avg2, FROM trades",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast).toHaveLength(1)
      expect(result.ast[0].type).toBe("select")
      if (result.ast[0].type === "select") {
        expect(result.ast[0].columns).toHaveLength(2)
      }
    })

    it("should accept a trailing comma after `SELECT *, ...`", () => {
      const result = parseToAst("SELECT *, rank() OVER () r, FROM trades")
      expect(result.errors).toHaveLength(0)
      expect(result.ast).toHaveLength(1)
    })

    it("should parse SELECT with WHERE clause", () => {
      const result = parseToAst(
        "SELECT symbol, price FROM trades WHERE price > 100",
      )

      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      expect(select.type).toBe("select")
      if (select.type === "select") {
        expect(select.where).toBeDefined()
        expect(select.where?.type).toBe("binary")
      }
    })

    it("should parse QuestDB SAMPLE BY clause", () => {
      const result = parseToAst("SELECT avg(price) FROM trades SAMPLE BY 1h")

      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.sampleBy).toBeDefined()
        expect(select.sampleBy?.duration).toBe("1h")
      }
    })

    it("should parse QuestDB LATEST ON clause", () => {
      const result = parseToAst(
        "SELECT * FROM trades LATEST ON timestamp PARTITION BY symbol",
      )

      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.latestOn).toBeDefined()
        expect(select.latestOn?.timestamp?.parts).toEqual(["timestamp"])
        expect(select.latestOn?.partitionBy).toHaveLength(1)
      }
    })

    it("should parse ASOF JOIN", () => {
      const result = parseToAst(
        "SELECT * FROM trades t ASOF JOIN quotes q ON t.symbol = q.symbol",
      )

      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.from?.[0].joins).toHaveLength(1)
        expect(select.from?.[0].joins?.[0].joinType).toBe("asof")
      }
    })

    it("should parse ASOF JOIN with TOLERANCE", () => {
      const result = parseToAst(
        "SELECT * FROM trades t ASOF JOIN quotes q ON t.ts = q.ts TOLERANCE 1h",
      )

      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.from?.[0].joins).toHaveLength(1)
        const join = select.from?.[0].joins?.[0]
        expect(join?.joinType).toBe("asof")
        expect(join?.tolerance).toBe("1h")
      }
    })

    it("should parse LT JOIN with TOLERANCE", () => {
      const result = parseToAst(
        "SELECT * FROM trades t LT JOIN quotes q ON t.ts = q.ts TOLERANCE 30s",
      )

      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.from?.[0].joins).toHaveLength(1)
        const join = select.from?.[0].joins?.[0]
        expect(join?.joinType).toBe("lt")
        expect(join?.tolerance).toBe("30s")
      }
    })

    // --- JOIN types (Chunk 3) ---

    it("should parse INNER JOIN", () => {
      const result = parseToAst(
        "SELECT * FROM trades t JOIN orders o ON t.id = o.trade_id",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        const join = select.from?.[0].joins?.[0]
        expect(join?.joinType).toBeUndefined() // plain JOIN = implicit inner
      }
    })

    it("should parse LEFT OUTER JOIN", () => {
      const result = parseToAst(
        "SELECT * FROM trades t LEFT OUTER JOIN orders o ON t.id = o.trade_id",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        const join = select.from?.[0].joins?.[0]
        expect(join?.joinType).toBe("left")
        expect(join?.outer).toBe(true)
      }
    })

    it("should parse LEFT JOIN (without OUTER)", () => {
      const result = parseToAst(
        "SELECT * FROM trades t LEFT JOIN orders o ON t.id = o.trade_id",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.from?.[0].joins?.[0].joinType).toBe("left")
      }
    })

    it("should parse CROSS JOIN", () => {
      const result = parseToAst("SELECT * FROM trades t CROSS JOIN orders o")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.from?.[0].joins?.[0].joinType).toBe("cross")
      }
    })

    // From QuestDB docs: SPLICE JOIN
    it("should parse SPLICE JOIN", () => {
      const result = parseToAst(
        "SELECT buy.timestamp, sell.timestamp FROM buy SPLICE JOIN sell",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.from?.[0].joins?.[0].joinType).toBe("splice")
      }
    })

    // From QuestDB docs: ASOF JOIN without ON clause
    it("should parse ASOF JOIN without ON clause", () => {
      const result = parseToAst(
        "SELECT * FROM market_data m ASOF JOIN core_price p",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        const join = select.from?.[0].joins?.[0]
        expect(join?.joinType).toBe("asof")
        expect(join?.on).toBeUndefined()
      }
    })

    // From QuestDB docs: ASOF JOIN with TOLERANCE 50T (50 milliseconds)
    it("should parse ASOF JOIN with TOLERANCE in milliseconds", () => {
      const result = parseToAst(
        "SELECT * FROM market_data ASOF JOIN core_price ON (symbol) TOLERANCE 50T",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        const join = select.from?.[0].joins?.[0]
        expect(join?.joinType).toBe("asof")
        expect(join?.tolerance).toBe("50T")
      }
    })

    // Multiple JOINs
    it("should parse multiple JOINs in one query", () => {
      const result = parseToAst(
        "SELECT * FROM trades t JOIN orders o ON t.id = o.trade_id LEFT JOIN users u ON o.user_id = u.id",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.from?.[0].joins).toHaveLength(2)
        expect(select.from?.[0].joins?.[1].joinType).toBe("left")
      }
    })

    // --- HORIZON JOIN ---

    it("should parse HORIZON JOIN with RANGE form and ON clause", () => {
      const result = parseToAst(
        "SELECT h.offset / 1000000000 AS horizon_sec, t.symbol, avg((m.best_bid + m.best_ask) / 2) AS avg_mid FROM fx_trades AS t HORIZON JOIN market_data AS m ON (symbol) RANGE FROM 1s TO 60s STEP 1s AS h ORDER BY t.symbol, horizon_sec",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      expect(stmt.type).toBe("select")
      if (stmt.type === "select") {
        const join = stmt.from?.[0].joins?.[0]
        expect(join?.joinType).toBe("horizon")
        expect(join?.on).toBeDefined()
        expect(join?.horizonRange).toEqual({
          from: "1s",
          to: "60s",
          step: "1s",
        })
        expect(join?.horizonAlias).toBe("h")
      }
    })

    it("should parse HORIZON JOIN with LIST form and ON clause", () => {
      const result = parseToAst(
        "SELECT h.offset / 1000000000 AS horizon_sec, t.symbol, avg((m.best_bid + m.best_ask) / 2 - t.price) AS avg_markout FROM fx_trades AS t HORIZON JOIN market_data AS m ON (symbol) LIST (1s, 5s, 30s, 1m) AS h ORDER BY t.symbol, horizon_sec",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        const join = stmt.from?.[0].joins?.[0]
        expect(join?.joinType).toBe("horizon")
        expect(join?.horizonList).toEqual(["1s", "5s", "30s", "1m"])
        expect(join?.horizonAlias).toBe("h")
      }
    })

    it("should parse HORIZON JOIN with negative offsets", () => {
      const result = parseToAst(
        "SELECT h.offset / 1000000000 AS horizon_sec, t.symbol, avg((m.best_bid + m.best_ask) / 2) AS avg_mid, count() AS sample_size FROM fx_trades AS t HORIZON JOIN market_data AS m ON (symbol) RANGE FROM -5s TO 5s STEP 1s AS h ORDER BY t.symbol, horizon_sec",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        const join = stmt.from?.[0].joins?.[0]
        expect(join?.horizonRange).toEqual({
          from: "-5s",
          to: "5s",
          step: "1s",
        })
      }
    })

    it("should parse HORIZON JOIN LIST with bare 0", () => {
      const result = parseToAst(
        "SELECT * FROM fx_trades t HORIZON JOIN market_data m ON (symbol) LIST (0, 1s, 5s, 30s, 1m, 5m) AS h",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        const join = stmt.from?.[0].joins?.[0]
        expect(join?.horizonList).toEqual(["0", "1s", "5s", "30s", "1m", "5m"])
      }
    })

    it("should parse HORIZON JOIN RANGE without ON clause", () => {
      const result = parseToAst(
        "SELECT * FROM fx_trades t HORIZON JOIN market_data m RANGE FROM 1s TO 60s STEP 1s AS h",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        const join = stmt.from?.[0].joins?.[0]
        expect(join?.joinType).toBe("horizon")
        expect(join?.on).toBeUndefined()
        expect(join?.horizonRange).toBeDefined()
      }
    })

    it("should parse HORIZON JOIN LIST without ON clause", () => {
      const result = parseToAst(
        "SELECT * FROM fx_trades t HORIZON JOIN market_data m LIST (1s, 5s, 30s) AS h",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        const join = stmt.from?.[0].joins?.[0]
        expect(join?.joinType).toBe("horizon")
        expect(join?.on).toBeUndefined()
        expect(join?.horizonList).toEqual(["1s", "5s", "30s"])
      }
    })

    it("should parse HORIZON JOIN LIST with single offset", () => {
      const result = parseToAst(
        "SELECT * FROM fx_trades t HORIZON JOIN market_data m ON (symbol) LIST (5s) AS h",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        const join = stmt.from?.[0].joins?.[0]
        expect(join?.horizonList).toEqual(["5s"])
      }
    })

    it("should roundtrip HORIZON JOIN with RANGE form", () => {
      const sql =
        "SELECT h.offset FROM fx_trades t HORIZON JOIN market_data m ON (symbol) RANGE FROM 1s TO 60s STEP 1s AS h"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      const regenerated = toSql(result.ast[0])
      const reparsed = parseToAst(regenerated)
      expect(reparsed.errors).toHaveLength(0)
    })

    it("should roundtrip HORIZON JOIN with LIST form", () => {
      const sql =
        "SELECT h.offset FROM fx_trades t HORIZON JOIN market_data m ON (symbol) LIST (1s, 5s, 30s, 1m) AS h"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      const regenerated = toSql(result.ast[0])
      const reparsed = parseToAst(regenerated)
      expect(reparsed.errors).toHaveLength(0)
    })

    it("should roundtrip HORIZON JOIN RANGE without ON", () => {
      const sql =
        "SELECT * FROM fx_trades t HORIZON JOIN market_data m RANGE FROM 1s TO 60s STEP 1s AS h"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      const regenerated = toSql(result.ast[0])
      const reparsed = parseToAst(regenerated)
      expect(reparsed.errors).toHaveLength(0)
    })

    it("should roundtrip HORIZON JOIN LIST without ON", () => {
      const sql =
        "SELECT * FROM fx_trades t HORIZON JOIN market_data m LIST (1s, 5s, 30s) AS h"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      const regenerated = toSql(result.ast[0])
      const reparsed = parseToAst(regenerated)
      expect(reparsed.errors).toHaveLength(0)
    })

    it("should roundtrip HORIZON JOIN with negative offsets", () => {
      const sql =
        "SELECT * FROM fx_trades t HORIZON JOIN market_data m ON (symbol) RANGE FROM -5s TO 5s STEP 1s AS h"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      const regenerated = toSql(result.ast[0])
      const reparsed = parseToAst(regenerated)
      expect(reparsed.errors).toHaveLength(0)
    })

    it("should parse EXPLAIN with HORIZON JOIN", () => {
      const result = parseToAst(
        "EXPLAIN SELECT h.offset / 1000000000 AS horizon_sec, t.symbol, avg((m.best_bid + m.best_ask) / 2) AS avg_mid FROM fx_trades AS t HORIZON JOIN market_data AS m ON (symbol) RANGE FROM 1s TO 60s STEP 1s AS h ORDER BY t.symbol, horizon_sec",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("explain")
    })

    it("should parse HORIZON JOIN with RANGE FROM 0s", () => {
      const result = parseToAst(
        "SELECT * FROM fx_trades t HORIZON JOIN market_data m ON (symbol) RANGE FROM 0s TO 5m STEP 1s AS h",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        const join = stmt.from?.[0].joins?.[0]
        expect(join?.horizonRange).toEqual({
          from: "0s",
          to: "5m",
          step: "1s",
        })
      }
    })

    it("should parse HORIZON JOIN with WHERE and GROUP BY", () => {
      const result = parseToAst(
        "SELECT t.symbol, h.offset / 1000000000 AS horizon_sec, count() AS n FROM fx_trades t HORIZON JOIN market_data m ON (symbol) RANGE FROM 0s TO 5m STEP 1s AS h WHERE t.timestamp IN '$yesterday' GROUP BY t.symbol, horizon_sec ORDER BY t.symbol, horizon_sec",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      expect(stmt.type).toBe("select")
      if (stmt.type === "select") {
        expect(stmt.where).toBeDefined()
        expect(stmt.groupBy).toBeDefined()
        expect(stmt.orderBy).toBeDefined()
      }
    })

    // --- LATERAL JOIN ---

    it("should parse CROSS JOIN LATERAL", () => {
      const result = parseToAst(
        "SELECT t.symbol, sub.avg_price FROM trades t CROSS JOIN LATERAL (SELECT avg(price) AS avg_price FROM trades WHERE symbol = t.symbol) sub",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        const join = stmt.from?.[0].joins?.[0]
        expect(join?.joinType).toBe("cross")
        expect(join?.lateral).toBe(true)
        expect(join?.table.table).toHaveProperty("type", "select")
        expect(join?.table.alias).toBe("sub")
      }
    })

    it("should parse LEFT JOIN LATERAL with ON clause", () => {
      const result = parseToAst(
        "SELECT t.symbol, t.price, sub.total_qty FROM trades t LEFT JOIN LATERAL (SELECT sum(quantity) AS total_qty FROM fx_trades WHERE symbol = t.symbol) sub ON true",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        const join = stmt.from?.[0].joins?.[0]
        expect(join?.joinType).toBe("left")
        expect(join?.lateral).toBe(true)
        expect(join?.on).toBeDefined()
      }
    })

    it("should parse LEFT OUTER JOIN LATERAL", () => {
      const result = parseToAst(
        "SELECT t.symbol, sub.cnt FROM trades t LEFT OUTER JOIN LATERAL (SELECT count(*) AS cnt FROM fx_trades WHERE symbol = t.symbol) sub ON true",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        const join = stmt.from?.[0].joins?.[0]
        expect(join?.joinType).toBe("left")
        expect(join?.outer).toBe(true)
        expect(join?.lateral).toBe(true)
      }
    })

    it("should parse INNER JOIN LATERAL", () => {
      const result = parseToAst(
        "SELECT t.symbol, sub.avg_price FROM trades t INNER JOIN LATERAL (SELECT avg(price) AS avg_price FROM fx_trades WHERE symbol = t.symbol) sub ON true",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        const join = stmt.from?.[0].joins?.[0]
        expect(join?.joinType).toBe("inner")
        expect(join?.lateral).toBe(true)
      }
    })

    it("should parse bare JOIN LATERAL (implicit inner)", () => {
      const result = parseToAst(
        "SELECT t.symbol, sub.avg_price FROM trades t JOIN LATERAL (SELECT avg(price) AS avg_price FROM fx_trades WHERE symbol = t.symbol) sub ON true",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        const join = stmt.from?.[0].joins?.[0]
        expect(join?.joinType).toBeUndefined() // bare JOIN = implicit inner
        expect(join?.lateral).toBe(true)
      }
    })

    it("should parse standalone LATERAL in comma-separated FROM", () => {
      const result = parseToAst(
        "SELECT t.symbol, sub.avg_price FROM trades t, LATERAL (SELECT avg(price) AS avg_price FROM fx_trades WHERE symbol = t.symbol) sub",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        expect(stmt.from).toHaveLength(2)
        expect(stmt.from?.[1].lateral).toBe(true)
        expect(stmt.from?.[1].table).toHaveProperty("type", "select")
        expect(stmt.from?.[1].alias).toBe("sub")
      }
    })

    it("should parse non-lateral JOIN (lateral should be undefined)", () => {
      const result = parseToAst(
        "SELECT * FROM trades t JOIN fx_trades f ON t.symbol = f.symbol",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        expect(stmt.from?.[0].joins?.[0].lateral).toBeUndefined()
      }
    })

    it("should parse LATERAL JOIN with nested subquery containing joins", () => {
      const result = parseToAst(
        "SELECT t.symbol, sub.avg_price FROM trades t JOIN LATERAL (SELECT avg(f.price) AS avg_price FROM fx_trades f JOIN market_data md ON f.symbol = md.symbol WHERE f.symbol = t.symbol) sub ON true",
      )
      expect(result.errors).toHaveLength(0)
    })

    it("should parse LATERAL JOIN with WHERE and GROUP BY", () => {
      const result = parseToAst(
        "SELECT t.symbol, sub.total FROM trades t CROSS JOIN LATERAL (SELECT sum(amount) AS total FROM trades WHERE symbol = t.symbol) sub WHERE t.side = 'buy' GROUP BY t.symbol, sub.total",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        expect(stmt.where).toBeDefined()
        expect(stmt.groupBy).toHaveLength(2)
      }
    })

    it("should roundtrip CROSS JOIN LATERAL", () => {
      const sql =
        "SELECT t.symbol, sub.avg_price FROM trades t CROSS JOIN LATERAL (SELECT avg(price) AS avg_price FROM trades WHERE symbol = t.symbol) sub"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      const regenerated = toSql(result.ast[0])
      const reparsed = parseToAst(regenerated)
      expect(reparsed.errors).toHaveLength(0)
      expect(reparsed.ast[0]).toEqual(result.ast[0])
    })

    it("should roundtrip LEFT JOIN LATERAL with ON", () => {
      const sql =
        "SELECT t.symbol, sub.total_qty FROM trades t LEFT JOIN LATERAL (SELECT sum(quantity) AS total_qty FROM fx_trades WHERE symbol = t.symbol) sub ON true"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      const regenerated = toSql(result.ast[0])
      const reparsed = parseToAst(regenerated)
      expect(reparsed.errors).toHaveLength(0)
      expect(reparsed.ast[0]).toEqual(result.ast[0])
    })

    it("should roundtrip standalone LATERAL in comma-separated FROM", () => {
      const sql =
        "SELECT t.symbol, sub.avg_price FROM trades t, LATERAL (SELECT avg(price) AS avg_price FROM fx_trades WHERE symbol = t.symbol) sub"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      const regenerated = toSql(result.ast[0])
      const reparsed = parseToAst(regenerated)
      expect(reparsed.errors).toHaveLength(0)
      expect(reparsed.ast[0]).toEqual(result.ast[0])
    })

    it("should roundtrip mixed comma FROM with LATERAL on the third source", () => {
      const sql =
        "SELECT * FROM trades t, fx_trades f, LATERAL (SELECT avg(price) AS avg_price FROM trades WHERE symbol = t.symbol) sub"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      expect(stmt.type).toBe("select")
      if (stmt.type === "select") {
        expect(stmt.from).toHaveLength(3)
        expect(stmt.from?.[1].lateral).toBeUndefined()
        expect(stmt.from?.[2].lateral).toBe(true)
      }
      const regenerated = toSql(stmt)
      const reparsed = parseToAst(regenerated)
      expect(reparsed.errors).toHaveLength(0)
      expect(reparsed.ast[0]).toEqual(result.ast[0])
    })

    // --- UNNEST ---

    it("should parse basic UNNEST with array literal", () => {
      const result = parseToAst("SELECT * FROM UNNEST(ARRAY[1, 2, 3])")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        expect(stmt.from?.[0].table).toHaveProperty("type", "unnest")
        if (stmt.from?.[0].table.type === "unnest") {
          expect(stmt.from[0].table.args).toHaveLength(1)
        }
      }
    })

    it("should parse UNNEST with multiple expressions", () => {
      const result = parseToAst(
        "SELECT * FROM UNNEST(ARRAY[1, 2], ARRAY[10, 20])",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        const table = stmt.from?.[0].table
        if (table?.type === "unnest") {
          expect(table.args).toHaveLength(2)
        }
      }
    })

    it("should parse UNNEST WITH ORDINALITY", () => {
      const result = parseToAst(
        "SELECT * FROM UNNEST(ARRAY[10.0, 20.0, 30.0]) WITH ORDINALITY",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        const table = stmt.from?.[0].table
        if (table?.type === "unnest") {
          expect(table.withOrdinality).toBe(true)
        }
      }
    })

    it("should parse UNNEST with AS alias and column aliases", () => {
      const result = parseToAst(
        "SELECT val, ord FROM UNNEST(ARRAY[10.0, 20.0]) WITH ORDINALITY AS t(val, ord)",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        expect(stmt.from?.[0].alias).toBe("t")
        expect(stmt.from?.[0].columnAliases).toEqual(["val", "ord"])
      }
    })

    it("should parse UNNEST with bare alias and column aliases", () => {
      const result = parseToAst(
        "SELECT u.val FROM UNNEST(ARRAY[1, 2, 3]) u(val)",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        expect(stmt.from?.[0].alias).toBe("u")
        expect(stmt.from?.[0].columnAliases).toEqual(["val"])
      }
    })

    it("should parse UNNEST with bare alias and no column aliases", () => {
      const result = parseToAst("SELECT u.value FROM UNNEST(ARRAY[1, 2, 3]) u")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        expect(stmt.from?.[0].alias).toBe("u")
        expect(stmt.from?.[0].columnAliases).toBeUndefined()
      }
    })

    it("should parse UNNEST in comma-join with real table (market_data)", () => {
      const result = parseToAst(
        "SELECT md.symbol, u.value, u.ordinality FROM market_data md, UNNEST(md.bids) WITH ORDINALITY u",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        expect(stmt.from).toHaveLength(2)
        expect(stmt.from?.[0].table).toHaveProperty("type", "qualifiedName")
        expect(stmt.from?.[1].table).toHaveProperty("type", "unnest")
        expect(stmt.from?.[1].alias).toBe("u")
      }
    })

    it("should parse UNNEST with column aliases in comma-join", () => {
      const result = parseToAst(
        "SELECT md.symbol, bid.price FROM market_data md, UNNEST(md.bids) WITH ORDINALITY bid(price, idx)",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        expect(stmt.from?.[1].alias).toBe("bid")
        expect(stmt.from?.[1].columnAliases).toEqual(["price", "idx"])
      }
    })

    it("should parse multiple UNNEST in same query", () => {
      const result = parseToAst(
        "SELECT u1.value, u2.value FROM UNNEST(ARRAY[1, 2]) u1, UNNEST(ARRAY[10, 20]) u2",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        expect(stmt.from).toHaveLength(2)
        expect(stmt.from?.[0].table).toHaveProperty("type", "unnest")
        expect(stmt.from?.[1].table).toHaveProperty("type", "unnest")
      }
    })

    it("should parse UNNEST with GROUP BY", () => {
      const result = parseToAst(
        "SELECT u.val, count(*) cnt FROM market_data md, UNNEST(md.bids) u(val) GROUP BY u.val",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        expect(stmt.groupBy).toHaveLength(1)
      }
    })

    it("should parse UNNEST with WHERE and ORDER BY", () => {
      const result = parseToAst(
        "SELECT u.value FROM UNNEST(ARRAY[3.0, 1.0, 2.0]) u WHERE u.value > 1.0 ORDER BY u.value DESC",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        expect(stmt.where).toBeDefined()
        expect(stmt.orderBy).toHaveLength(1)
      }
    })

    // --- JSON UNNEST with COLUMNS ---

    it("should parse JSON UNNEST with COLUMNS", () => {
      const result = parseToAst(
        "SELECT u.price, u.name FROM events e, UNNEST(e.payload COLUMNS(price DOUBLE, name VARCHAR)) u",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        const table = stmt.from?.[1].table
        if (table?.type === "unnest") {
          expect(table.args).toHaveLength(1)
          expect(table.args[0].columns).toHaveLength(2)
          expect(table.args[0].columns?.[0].name).toBe("price")
          expect(table.args[0].columns?.[0].dataType).toBe("DOUBLE")
          expect(table.args[0].columns?.[1].name).toBe("name")
          expect(table.args[0].columns?.[1].dataType).toBe("VARCHAR")
        }
      }
    })

    it("should parse JSON UNNEST with single COLUMNS def", () => {
      const result = parseToAst(
        "SELECT u.val FROM t, UNNEST(t.json_col COLUMNS(val DOUBLE)) u",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        const table = stmt.from?.[1].table
        if (table?.type === "unnest") {
          expect(table.args[0].columns).toHaveLength(1)
          expect(table.args[0].columns?.[0].name).toBe("val")
          expect(table.args[0].columns?.[0].dataType).toBe("DOUBLE")
        }
      }
    })

    it("should parse JSON UNNEST with json_extract and COLUMNS", () => {
      const result = parseToAst(
        "SELECT u.price, u.side FROM events e, UNNEST(json_extract(e.payload, '$.trades') COLUMNS(price DOUBLE, side VARCHAR)) u",
      )
      expect(result.errors).toHaveLength(0)
    })

    it("should parse mixed JSON + typed array in same UNNEST", () => {
      const result = parseToAst(
        "SELECT u.tag, u.score FROM t, UNNEST(t.tags_json COLUMNS(tag VARCHAR), t.scores_array) u(tag, score)",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        const table = stmt.from?.[1].table
        if (table?.type === "unnest") {
          expect(table.args).toHaveLength(2)
          // First arg has COLUMNS
          expect(table.args[0].columns).toHaveLength(1)
          expect(table.args[0].columns?.[0].name).toBe("tag")
          // Second arg has no COLUMNS (typed array)
          expect(table.args[1].columns).toBeUndefined()
        }
      }
    })

    // --- PR #6830 examples (questdb/questdb) ---

    it("should parse PR #6830 array example: flatten array column", () => {
      const result = parseToAst(
        "SELECT t.ts, u.price FROM trades t, UNNEST(t.prices) u(price)",
      )
      expect(result.errors).toHaveLength(0)
    })

    it("should parse PR #6830 array example: unnest multiple arrays", () => {
      const result = parseToAst(
        "SELECT t.ts, u.bid, u.ask FROM orderbook t, UNNEST(t.bid_prices, t.ask_prices) u(bid, ask)",
      )
      expect(result.errors).toHaveLength(0)
    })

    it("should parse PR #6830 array example: WITH ORDINALITY", () => {
      const result = parseToAst(
        "SELECT u.val, u.pos FROM t, UNNEST(t.arr) WITH ORDINALITY u(val, pos)",
      )
      expect(result.errors).toHaveLength(0)
    })

    it("should parse PR #6830 array example: standalone", () => {
      const result = parseToAst(
        "SELECT * FROM UNNEST(ARRAY[1.0, 2.0, 3.0]) u(val)",
      )
      expect(result.errors).toHaveLength(0)
    })

    it("should parse PR #6830 JSON example: object array with typed columns", () => {
      const result = parseToAst(
        "SELECT u.price, u.name FROM events e, UNNEST(e.payload COLUMNS(price DOUBLE, name VARCHAR)) u",
      )
      expect(result.errors).toHaveLength(0)
    })

    it("should parse PR #6830 JSON example: scalar array", () => {
      const result = parseToAst(
        "SELECT u.val FROM t, UNNEST(t.json_col COLUMNS(val DOUBLE)) u",
      )
      expect(result.errors).toHaveLength(0)
    })

    it("should parse PR #6830 JSON example: json_extract with COLUMNS", () => {
      const result = parseToAst(
        "SELECT u.price, u.side FROM events e, UNNEST(json_extract(e.payload, '$.trades') COLUMNS(price DOUBLE, side VARCHAR)) u",
      )
      expect(result.errors).toHaveLength(0)
    })

    it("should parse PR #6830 JSON example: mixed JSON + typed array", () => {
      const result = parseToAst(
        "SELECT u.tag, u.score FROM t, UNNEST(t.tags_json COLUMNS(tag VARCHAR), t.scores_array) u(tag, score)",
      )
      expect(result.errors).toHaveLength(0)
    })

    it("should roundtrip JSON UNNEST with COLUMNS", () => {
      const sql =
        "SELECT u.price, u.name FROM events e, UNNEST(e.payload COLUMNS(price DOUBLE, name VARCHAR)) u"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      const regenerated = toSql(result.ast[0])
      const reparsed = parseToAst(regenerated)
      expect(reparsed.errors).toHaveLength(0)
      expect(reparsed.ast[0]).toEqual(result.ast[0])
    })

    it("should roundtrip basic UNNEST", () => {
      const sql = "SELECT * FROM UNNEST(ARRAY[1, 2, 3])"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      const regenerated = toSql(result.ast[0])
      const reparsed = parseToAst(regenerated)
      expect(reparsed.errors).toHaveLength(0)
      expect(reparsed.ast[0]).toEqual(result.ast[0])
    })

    it("should roundtrip UNNEST WITH ORDINALITY and column aliases", () => {
      const sql =
        "SELECT val, ord FROM UNNEST(ARRAY[10.0, 20.0]) WITH ORDINALITY AS t(val, ord)"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      const regenerated = toSql(result.ast[0])
      const reparsed = parseToAst(regenerated)
      expect(reparsed.errors).toHaveLength(0)
      expect(reparsed.ast[0]).toEqual(result.ast[0])
    })

    it("should roundtrip UNNEST in comma-join with table", () => {
      const sql =
        "SELECT md.symbol, u.value FROM market_data md, UNNEST(md.bids) WITH ORDINALITY u"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      const regenerated = toSql(result.ast[0])
      const reparsed = parseToAst(regenerated)
      expect(reparsed.errors).toHaveLength(0)
      expect(reparsed.ast[0]).toEqual(result.ast[0])
    })

    // --- Non-reserved keyword edge cases ---

    it("should parse 'lateral' as column alias", () => {
      const result = parseToAst("SELECT price AS lateral FROM trades")
      expect(result.errors).toHaveLength(0)
    })

    it("should parse 'ordinality' as column alias", () => {
      const result = parseToAst("SELECT price AS ordinality FROM trades")
      expect(result.errors).toHaveLength(0)
    })

    it("should parse 'bloom_filter' and 'raw_array_encoding' as aliases", () => {
      const result = parseToAst(
        "SELECT price AS bloom_filter, amount AS raw_array_encoding FROM trades",
      )
      expect(result.errors).toHaveLength(0)
    })

    it("should parse INSERT statement", () => {
      const result = parseToAst(
        "INSERT INTO trades (symbol, price) VALUES ('BTC', 100)",
      )

      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("insert")
      if (result.ast[0].type === "insert") {
        expect(result.ast[0].table.parts).toEqual(["trades"])
        expect(result.ast[0].columns).toEqual(["symbol", "price"])
        expect(result.ast[0].values).toHaveLength(1)
      }
    })

    it("should parse INSERT INTO with quoted table name", () => {
      const result = parseToAst("INSERT INTO 'my_table' VALUES (1, 2, 3)")

      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("insert")
      if (result.ast[0].type === "insert") {
        expect(result.ast[0].table.parts).toEqual(["my_table"])
        expect(result.ast[0].values).toHaveLength(1)
      }
    })

    it("should parse UPDATE statement", () => {
      const result = parseToAst(
        "UPDATE trades SET price = 200 WHERE symbol = 'BTC'",
      )

      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("update")
    })

    it("should parse multiple statements", () => {
      const result = parseToAst(`
        SELECT * FROM trades;
        SELECT * FROM quotes
      `)

      expect(result.errors).toHaveLength(0)
      expect(result.ast).toHaveLength(2)
    })
  })

  describe("numeric literal parsing", () => {
    it("should parse integer with underscores correctly", () => {
      const result = parseToAst("SELECT 1_000_000 FROM t")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0] as AST.SelectStatement
      const col = select.columns[0] as AST.ExpressionSelectItem
      const lit = col.expression as AST.Literal
      expect(lit.value).toBe(1000000)
      expect(lit.raw).toBe("1_000_000")
    })

    it("should parse float with underscores correctly", () => {
      const result = parseToAst("SELECT 1_234.567_89 FROM t")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0] as AST.SelectStatement
      const col = select.columns[0] as AST.ExpressionSelectItem
      const lit = col.expression as AST.Literal
      expect(lit.value).toBeCloseTo(1234.56789)
    })

    it("should parse number without underscores unchanged", () => {
      const result = parseToAst("SELECT 42 FROM t")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0] as AST.SelectStatement
      const col = select.columns[0] as AST.ExpressionSelectItem
      const lit = col.expression as AST.Literal
      expect(lit.value).toBe(42)
    })

    it("should preserve precision for large long values", () => {
      const result = parseToAst("SELECT 9223372036854775807L FROM t")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0] as AST.SelectStatement
      const col = select.columns[0] as AST.ExpressionSelectItem
      const lit = col.expression as AST.Literal
      expect(lit.value).toBe("9223372036854775807")
      expect(lit.raw).toBe("9223372036854775807L")
    })

    it("should use number for safe long values", () => {
      const result = parseToAst("SELECT 42L FROM t")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0] as AST.SelectStatement
      const col = select.columns[0] as AST.ExpressionSelectItem
      const lit = col.expression as AST.Literal
      expect(lit.value).toBe(42)
      expect(typeof lit.value).toBe("number")
    })

    it("should handle long with underscores and precision", () => {
      const result = parseToAst("SELECT 9_223_372_036_854_775_807L FROM t")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0] as AST.SelectStatement
      const col = select.columns[0] as AST.ExpressionSelectItem
      const lit = col.expression as AST.Literal
      expect(lit.value).toBe("9223372036854775807")
    })
  })

  describe("quoted identifier escaping", () => {
    it("should unescape double quotes in identifier name", () => {
      const result = parseToAst('SELECT "my""col" FROM t')
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0] as AST.SelectStatement
      const col = select.columns[0] as AST.ExpressionSelectItem
      const ref = col.expression as AST.ColumnRef
      expect(ref.name.parts[0]).toBe('my"col')
    })
  })

  describe("window frame modes", () => {
    it("should parse ROWS window frame", () => {
      const result = parseToAst(
        "SELECT sum(x) OVER (ORDER BY ts ROWS BETWEEN 1 PRECEDING AND CURRENT ROW) FROM t",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0] as AST.SelectStatement
      const col = select.columns[0] as AST.ExpressionSelectItem
      const fn = col.expression as AST.FunctionCall
      expect(fn.over?.frame?.mode).toBe("rows")
    })

    it("should parse RANGE window frame", () => {
      const result = parseToAst(
        "SELECT sum(x) OVER (ORDER BY ts RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) FROM t",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0] as AST.SelectStatement
      const col = select.columns[0] as AST.ExpressionSelectItem
      const fn = col.expression as AST.FunctionCall
      expect(fn.over?.frame?.mode).toBe("range")
    })

    it("should parse CUMULATIVE window frame", () => {
      const result = parseToAst(
        "SELECT sum(x) OVER (ORDER BY ts CUMULATIVE) FROM t",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0] as AST.SelectStatement
      const col = select.columns[0] as AST.ExpressionSelectItem
      const fn = col.expression as AST.FunctionCall
      expect(fn.over?.frame?.mode).toBe("cumulative")
    })

    it("should parse CUMULATIVE shorthand (no BETWEEN clause)", () => {
      const result = parseToAst(
        "SELECT sum(price) OVER (PARTITION BY symbol ORDER BY timestamp CUMULATIVE) FROM trades",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0] as AST.SelectStatement
      const col = select.columns[0] as AST.ExpressionSelectItem
      const fn = col.expression as AST.FunctionCall
      expect(fn.over?.frame?.mode).toBe("cumulative")
      expect(fn.over?.frame?.start).toBeUndefined()
      expect(fn.over?.frame?.end).toBeUndefined()
    })

    it("should parse ROWS frame with EXCLUDE CURRENT ROW", () => {
      const result = parseToAst(
        "SELECT sum(price) OVER (ORDER BY timestamp ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW EXCLUDE CURRENT ROW) FROM trades",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0] as AST.SelectStatement
      const col = select.columns[0] as AST.ExpressionSelectItem
      const fn = col.expression as AST.FunctionCall
      expect(fn.over?.frame?.mode).toBe("rows")
      expect(fn.over?.frame?.exclude).toBe("currentRow")
    })
  })

  describe("toSql", () => {
    it("should serialize simple SELECT back to SQL", () => {
      const result = parseToAst("SELECT * FROM trades")
      const sql = toSql(result.ast[0])

      expect(sql).toBe("SELECT * FROM trades")
    })

    it("should serialize SELECT with columns and alias", () => {
      const result = parseToAst("SELECT symbol, price AS p FROM trades")
      const sql = toSql(result.ast[0])

      expect(sql).toBe("SELECT symbol, price AS p FROM trades")
    })

    it("should serialize SELECT with WHERE", () => {
      const result = parseToAst("SELECT * FROM trades WHERE price > 100")
      const sql = toSql(result.ast[0])

      expect(sql).toBe("SELECT * FROM trades WHERE price > 100")
    })

    it("should serialize SAMPLE BY", () => {
      const result = parseToAst("SELECT avg(price) FROM trades SAMPLE BY 1h")
      const sql = toSql(result.ast[0])

      expect(sql).toContain("SAMPLE BY 1h")
    })

    it("should serialize LATEST ON", () => {
      const result = parseToAst(
        "SELECT * FROM trades LATEST ON timestamp PARTITION BY symbol",
      )
      const sql = toSql(result.ast[0])

      expect(sql).toContain("LATEST ON timestamp PARTITION BY symbol")
    })

    it("should serialize INSERT", () => {
      const result = parseToAst(
        "INSERT INTO trades (symbol, price) VALUES ('BTC', 100)",
      )
      const sql = toSql(result.ast[0])

      expect(sql).toContain("INSERT INTO trades")
      expect(sql).toContain("VALUES")
    })

    it("should serialize INSERT with quoted table name", () => {
      const result = parseToAst("INSERT INTO 'my_table' VALUES (1, 2, 3)")
      const sql = toSql(result.ast[0])

      expect(sql).toContain("INSERT INTO my_table")
      expect(sql).toContain("VALUES")
    })

    it("should serialize UPDATE", () => {
      const result = parseToAst(
        "UPDATE trades SET price = 200 WHERE symbol = 'BTC'",
      )
      const sql = toSql(result.ast[0])

      expect(sql).toContain("UPDATE trades SET")
      expect(sql).toContain("WHERE")
    })

    it("should handle string escaping", () => {
      const result = parseToAst("SELECT * FROM trades WHERE name = 'O''Brien'")
      const sql = toSql(result.ast[0])

      expect(sql).toContain("O''Brien")
    })

    it("should serialize complex expressions", () => {
      const result = parseToAst(
        "SELECT * FROM trades WHERE (price > 100 AND symbol = 'BTC') OR volume > 1000",
      )
      const sql = toSql(result.ast[0])

      expect(sql).toContain("AND")
      expect(sql).toContain("OR")
    })

    it("should serialize function calls", () => {
      const result = parseToAst(
        "SELECT count(*), avg(price), sum(volume) FROM trades",
      )
      const sql = toSql(result.ast[0])

      expect(sql).toContain("count(*)")
      expect(sql).toContain("avg(price)")
      expect(sql).toContain("sum(volume)")
    })

    it("should serialize GROUP BY and ORDER BY", () => {
      const result = parseToAst(
        "SELECT symbol, avg(price) FROM trades GROUP BY symbol ORDER BY symbol DESC",
      )
      const sql = toSql(result.ast[0])

      expect(sql).toContain("GROUP BY symbol")
      expect(sql).toContain("ORDER BY symbol DESC")
    })

    it("should serialize SET TYPE WAL correctly", () => {
      const stmt: AST.SetTypeStatement = {
        type: "setType",
        wal: true,
        bypass: false,
      }
      expect(toSql(stmt)).toBe("SET TYPE WAL")
    })

    it("should serialize SET TYPE BYPASS WAL correctly", () => {
      const stmt: AST.SetTypeStatement = {
        type: "setType",
        wal: true,
        bypass: true,
      }
      expect(toSql(stmt)).toBe("SET TYPE BYPASS WAL")
    })

    it("should quote reserved keywords used as identifiers", () => {
      const result = parseToAst('SELECT "select" FROM t')
      expect(result.errors).toHaveLength(0)
      const sql = toSql(result.ast[0])
      expect(sql).toContain('"select"')
    })

    it("should not quote non-reserved keywords used as identifiers", () => {
      const result = parseToAst("SELECT volume FROM trades")
      expect(result.errors).toHaveLength(0)
      const sql = toSql(result.ast[0])
      expect(sql).toContain("volume")
      expect(sql).not.toContain("'volume'")
    })

    it("should quote other reserved keywords as identifiers", () => {
      const reservedWords = ["from", "where", "table", "insert", "update"]
      for (const word of reservedWords) {
        const result = parseToAst(`SELECT "${word}" FROM t`)
        expect(result.errors).toHaveLength(0)
        const sql = toSql(result.ast[0])
        expect(sql).toContain(`"${word}"`)
      }
    })

    it("should quote identifiers with spaces", () => {
      const result = parseToAst('SELECT "total amount" FROM trades')
      expect(result.errors).toHaveLength(0)
      const sql = toSql(result.ast)
      expect(sql).toContain('"total amount"')
      expect(sql).not.toContain("'total amount'")
    })

    it("should quote table names in FROM position", () => {
      const result = parseToAst('SELECT * FROM "select"')
      expect(result.errors).toHaveLength(0)
      const sql = toSql(result.ast)
      expect(sql).toContain('"select"')
      expect(sql).not.toContain("'select'")
    })

    it("should escape inner double quotes in identifiers", () => {
      const result = parseToAst('SELECT "my""col" FROM t')
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const col = stmt.columns[0] as AST.ExpressionSelectItem
      const ref = col.expression as AST.ColumnRef
      expect(ref.name.parts[0]).toBe('my"col')
      const sql = toSql(stmt)
      expect(sql).toContain('"my""col"')
    })

    it("should serialize RESUME WAL with fromTransaction (takes precedence over fromTxn)", () => {
      const stmt: AST.ResumeWalStatement = {
        type: "resumeWal",
        fromTransaction: 5,
        fromTxn: 10,
      }
      const sql = toSql(stmt)
      expect(sql).toBe("RESUME WAL FROM TRANSACTION 5")
      expect(sql).not.toContain("FROM TXN")
    })

    // BUG: CREATE TABLE indexes are emitted outside the column parentheses.
    // toSql builds `(col1 INT, col2 STRING)` then appends `, INDEX(name)` OUTSIDE the parens.
    // EXPECTED: "CREATE TABLE my_table (id INT, name STRING, INDEX(name))"
    it("CREATE TABLE indexes emitted outside column parentheses", () => {
      const stmt: AST.CreateTableStatement = {
        type: "createTable",
        table: { type: "qualifiedName", parts: ["my_table"] },
        columns: [
          { type: "columnDefinition", name: "id", dataType: "INT" },
          { type: "columnDefinition", name: "name", dataType: "STRING" },
        ],
        indexes: [
          {
            type: "indexDefinition",
            column: { type: "qualifiedName", parts: ["name"] },
          },
        ],
      }
      const sql = toSql(stmt)
      expect(sql).toContain("), INDEX(") // BUG — INDEX is outside parens
      expect(sql).not.toContain(", INDEX(name))") // correct form NOT present
    })

    // BUG: binaryExprToSql drops parentheses, changing operator precedence semantics.
    // Without ParenExpression in the AST, nested binary expressions lose their grouping.
    // AST says multiply(add(a, b), c) meaning (a+b)*c, but toSql outputs "a + b * c".
    // EXPECTED: "(a + b) * c"
    it("nested binary expressions preserve operator precedence", () => {
      const stmt: AST.SelectStatement = {
        type: "select",
        columns: [
          {
            type: "selectItem",
            expression: {
              type: "binary",
              operator: "*",
              left: {
                type: "binary",
                operator: "+",
                left: {
                  type: "column",
                  name: { type: "qualifiedName", parts: ["a"] },
                },
                right: {
                  type: "column",
                  name: { type: "qualifiedName", parts: ["b"] },
                },
              } as AST.BinaryExpression,
              right: {
                type: "column",
                name: { type: "qualifiedName", parts: ["c"] },
              },
            } as AST.BinaryExpression,
          } as AST.ExpressionSelectItem,
        ],
      }
      const sql = toSql(stmt)
      expect(sql).toContain("(a + b) * c")
    })

    it("boolean precedence: (a OR b) AND c", () => {
      const stmt: AST.SelectStatement = {
        type: "select",
        columns: [{ type: "star" }],
        from: [
          {
            type: "tableRef",
            table: { type: "qualifiedName", parts: ["t"] },
          },
        ],
        where: {
          type: "binary",
          operator: "AND",
          left: {
            type: "binary",
            operator: "OR",
            left: {
              type: "column",
              name: { type: "qualifiedName", parts: ["a"] },
            },
            right: {
              type: "column",
              name: { type: "qualifiedName", parts: ["b"] },
            },
          } as AST.BinaryExpression,
          right: {
            type: "column",
            name: { type: "qualifiedName", parts: ["c"] },
          },
        } as AST.BinaryExpression,
      }
      const sql = toSql(stmt)
      expect(sql).toContain("(a OR b) AND c")
    })
  })

  describe("round-trip parsing", () => {
    const queries = [
      "SELECT * FROM trades",
      "SELECT symbol, price FROM trades WHERE price > 100",
      "SELECT avg(price) FROM trades SAMPLE BY 1h",
      "SELECT * FROM trades LATEST ON timestamp PARTITION BY symbol",
      "INSERT INTO trades VALUES (1, 'BTC', 100)",
      "UPDATE trades SET price = 200",
    ]

    for (const query of queries) {
      it(`should round-trip: ${query}`, () => {
        const result1 = parseToAst(query)
        expect(result1.errors).toHaveLength(0)

        const sql = toSql(result1.ast[0])
        const result2 = parseToAst(sql)

        expect(result2.errors).toHaveLength(0)
        expect(result2.ast[0].type).toBe(result1.ast[0].type)
      })
    }
  })

  describe("DDL statements", () => {
    describe("DROP TABLE", () => {
      it("should parse DROP TABLE", () => {
        const result = parseToAst("DROP TABLE trades")

        expect(result.errors).toHaveLength(0)
        expect(result.ast[0].type).toBe("dropTable")
        if (result.ast[0].type === "dropTable") {
          expect(result.ast[0].table?.parts).toEqual(["trades"])
        }
      })

      it("should parse DROP TABLE IF EXISTS", () => {
        const result = parseToAst("DROP TABLE IF EXISTS trades")

        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "dropTable") {
          expect(result.ast[0].ifExists).toBe(true)
          expect(result.ast[0].table?.parts).toEqual(["trades"])
        }
      })

      it("should parse DROP ALL TABLES", () => {
        const result = parseToAst("DROP ALL TABLES")

        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "dropTable") {
          expect(result.ast[0].allTables).toBe(true)
        }
      })

      it("should serialize DROP TABLE back to SQL", () => {
        const result = parseToAst("DROP TABLE IF EXISTS trades")
        const sql = toSql(result.ast[0])
        expect(sql).toBe("DROP TABLE IF EXISTS trades")
      })

      it("should serialize DROP ALL TABLES back to SQL", () => {
        const result = parseToAst("DROP ALL TABLES")
        const sql = toSql(result.ast[0])
        expect(sql).toBe("DROP ALL TABLES")
      })
    })

    describe("TRUNCATE TABLE", () => {
      it("should parse TRUNCATE TABLE", () => {
        const result = parseToAst("TRUNCATE TABLE trades")

        expect(result.errors).toHaveLength(0)
        expect(result.ast[0].type).toBe("truncateTable")
        if (result.ast[0].type === "truncateTable") {
          expect(result.ast[0].tables[0].parts).toEqual(["trades"])
        }
      })

      it("should parse TRUNCATE TABLE IF EXISTS", () => {
        const result = parseToAst("TRUNCATE TABLE IF EXISTS trades")

        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "truncateTable") {
          expect(result.ast[0].ifExists).toBe(true)
        }
      })

      it("should serialize TRUNCATE TABLE back to SQL", () => {
        const result = parseToAst("TRUNCATE TABLE IF EXISTS trades")
        const sql = toSql(result.ast[0])
        expect(sql).toBe("TRUNCATE TABLE IF EXISTS trades")
      })

      it("should parse TRUNCATE TABLE with multiple tables", () => {
        const result = parseToAst("TRUNCATE TABLE t1, t2, t3")
        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "truncateTable") {
          expect(result.ast[0].tables).toHaveLength(3)
          expect(result.ast[0].tables[0].parts).toEqual(["t1"])
          expect(result.ast[0].tables[1].parts).toEqual(["t2"])
          expect(result.ast[0].tables[2].parts).toEqual(["t3"])
        }
      })

      it("should parse TRUNCATE TABLE IF EXISTS ONLY", () => {
        const result = parseToAst("TRUNCATE TABLE IF EXISTS ONLY t1")
        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "truncateTable") {
          expect(result.ast[0].ifExists).toBe(true)
          expect(result.ast[0].only).toBe(true)
          expect(result.ast[0].tables[0].parts).toEqual(["t1"])
        }
      })

      it("should parse TRUNCATE TABLE with KEEP SYMBOL MAPS", () => {
        const result = parseToAst("TRUNCATE TABLE t1 KEEP SYMBOL MAPS")
        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "truncateTable") {
          expect(result.ast[0].keepSymbolMaps).toBe(true)
          expect(result.ast[0].tables[0].parts).toEqual(["t1"])
        }
      })

      it("should parse TRUNCATE TABLE full combo", () => {
        const result = parseToAst(
          "TRUNCATE TABLE IF EXISTS ONLY t1, t2 KEEP SYMBOL MAPS",
        )
        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "truncateTable") {
          expect(result.ast[0].ifExists).toBe(true)
          expect(result.ast[0].only).toBe(true)
          expect(result.ast[0].tables).toHaveLength(2)
          expect(result.ast[0].keepSymbolMaps).toBe(true)
        }
      })

      it("should round-trip TRUNCATE TABLE with multiple tables", () => {
        const result = parseToAst("TRUNCATE TABLE t1, t2, t3")
        const sql = toSql(result.ast[0])
        expect(sql).toBe("TRUNCATE TABLE t1, t2, t3")
      })

      it("should round-trip TRUNCATE TABLE IF EXISTS ONLY", () => {
        const result = parseToAst("TRUNCATE TABLE IF EXISTS ONLY t1")
        const sql = toSql(result.ast[0])
        expect(sql).toBe("TRUNCATE TABLE IF EXISTS ONLY t1")
      })

      it("should round-trip TRUNCATE TABLE KEEP SYMBOL MAPS", () => {
        const result = parseToAst("TRUNCATE TABLE t1 KEEP SYMBOL MAPS")
        const sql = toSql(result.ast[0])
        expect(sql).toBe("TRUNCATE TABLE t1 KEEP SYMBOL MAPS")
      })

      it("should round-trip TRUNCATE TABLE full combo", () => {
        const result = parseToAst(
          "TRUNCATE TABLE IF EXISTS ONLY t1, t2 KEEP SYMBOL MAPS",
        )
        const sql = toSql(result.ast[0])
        expect(sql).toBe(
          "TRUNCATE TABLE IF EXISTS ONLY t1, t2 KEEP SYMBOL MAPS",
        )
      })
    })

    describe("RENAME TABLE", () => {
      it("should parse RENAME TABLE", () => {
        const result = parseToAst("RENAME TABLE old_trades TO new_trades")

        expect(result.errors).toHaveLength(0)
        expect(result.ast[0].type).toBe("renameTable")
        if (result.ast[0].type === "renameTable") {
          expect(result.ast[0].from.parts).toEqual(["old_trades"])
          expect(result.ast[0].to.parts).toEqual(["new_trades"])
        }
      })

      it("should serialize RENAME TABLE back to SQL", () => {
        const result = parseToAst("RENAME TABLE old_trades TO new_trades")
        const sql = toSql(result.ast[0])
        expect(sql).toBe("RENAME TABLE old_trades TO new_trades")
      })

      it("should parse RENAME TABLE with quoted names", () => {
        const result = parseToAst("RENAME TABLE 'old.csv' TO 'new_table'")
        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "renameTable") {
          expect(result.ast[0].from.parts).toEqual(["old.csv"])
          expect(result.ast[0].to.parts).toEqual(["new_table"])
        }
      })

      it("should parse RENAME TABLE with mixed quoted and unquoted", () => {
        const result = parseToAst("RENAME TABLE 'old_name' TO new_table")
        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "renameTable") {
          expect(result.ast[0].from.parts).toEqual(["old_name"])
          expect(result.ast[0].to.parts).toEqual(["new_table"])
        }
      })

      it("should serialize RENAME TABLE with quoted names back to SQL", () => {
        const result = parseToAst("RENAME TABLE 'old.csv' TO 'new_table'")
        const sql = toSql(result.ast[0])
        expect(sql).toContain("RENAME TABLE")
        expect(sql).toContain("TO")
      })
    })

    describe("SHOW statements", () => {
      it("should parse SHOW TABLES", () => {
        const result = parseToAst("SHOW TABLES")

        expect(result.errors).toHaveLength(0)
        expect(result.ast[0].type).toBe("show")
        if (result.ast[0].type === "show") {
          expect(result.ast[0].showType).toBe("tables")
        }
      })

      it("should parse SHOW COLUMNS FROM table", () => {
        const result = parseToAst("SHOW COLUMNS FROM trades")

        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "show") {
          expect(result.ast[0].showType).toBe("columns")
          expect(result.ast[0].table?.parts).toEqual(["trades"])
        }
      })

      it("should parse SHOW PARTITIONS FROM table", () => {
        const result = parseToAst("SHOW PARTITIONS FROM trades")

        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "show") {
          expect(result.ast[0].showType).toBe("partitions")
          expect(result.ast[0].table?.parts).toEqual(["trades"])
        }
      })

      it("should parse SHOW CREATE TABLE", () => {
        const result = parseToAst("SHOW CREATE TABLE trades")

        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "show") {
          expect(result.ast[0].showType).toBe("createTable")
          expect(result.ast[0].table?.parts).toEqual(["trades"])
        }
      })

      it("should serialize SHOW statements back to SQL", () => {
        expect(toSql(parseToAst("SHOW TABLES").ast[0])).toBe("SHOW TABLES")
        expect(toSql(parseToAst("SHOW COLUMNS FROM trades").ast[0])).toBe(
          "SHOW COLUMNS FROM trades",
        )
        expect(toSql(parseToAst("SHOW PARTITIONS FROM trades").ast[0])).toBe(
          "SHOW PARTITIONS FROM trades",
        )
        expect(toSql(parseToAst("SHOW CREATE TABLE trades").ast[0])).toBe(
          "SHOW CREATE TABLE trades",
        )
      })
    })

    describe("EXPLAIN statement", () => {
      it("should parse EXPLAIN SELECT", () => {
        const result = parseToAst("EXPLAIN SELECT * FROM trades")

        expect(result.errors).toHaveLength(0)
        expect(result.ast[0].type).toBe("explain")
        if (result.ast[0].type === "explain") {
          expect(result.ast[0].statement.type).toBe("select")
        }
      })

      it("should serialize EXPLAIN back to SQL", () => {
        const result = parseToAst("EXPLAIN SELECT * FROM trades")
        const sql = toSql(result.ast[0])
        expect(sql).toBe("EXPLAIN SELECT * FROM trades")
      })
    })

    describe("CREATE TABLE", () => {
      it("should parse basic CREATE TABLE", () => {
        const result = parseToAst(
          "CREATE TABLE trades (symbol STRING, price DOUBLE)",
        )

        expect(result.errors).toHaveLength(0)
        expect(result.ast[0].type).toBe("createTable")
        if (result.ast[0].type === "createTable") {
          expect(result.ast[0].table.parts).toEqual(["trades"])
          expect(result.ast[0].columns).toHaveLength(2)
          expect(result.ast[0].columns?.[0].name).toBe("symbol")
          expect(result.ast[0].columns?.[0].dataType).toBe("STRING")
        }
      })

      it("should parse CREATE TABLE IF NOT EXISTS", () => {
        const result = parseToAst(
          "CREATE TABLE IF NOT EXISTS trades (symbol STRING)",
        )

        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "createTable") {
          expect(result.ast[0].ifNotExists).toBe(true)
        }
      })

      it("should parse CREATE TABLE with TIMESTAMP", () => {
        const result = parseToAst(
          "CREATE TABLE trades (ts TIMESTAMP, price DOUBLE) TIMESTAMP(ts)",
        )

        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "createTable") {
          expect(result.ast[0].timestamp).toBe("ts")
        }
      })

      it("should parse CREATE TABLE with PARTITION BY", () => {
        const result = parseToAst(
          "CREATE TABLE trades (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY",
        )

        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "createTable") {
          expect(result.ast[0].partitionBy).toBe("DAY")
        }
      })

      it("should parse CREATE TABLE with WAL", () => {
        const result = parseToAst(
          "CREATE TABLE trades (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY WAL",
        )

        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "createTable") {
          expect(result.ast[0].wal).toBe(true)
        }
      })

      it("should parse CREATE TABLE with BYPASS WAL", () => {
        const result = parseToAst(
          "CREATE TABLE trades (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY BYPASS WAL",
        )

        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "createTable") {
          expect(result.ast[0].bypassWal).toBe(true)
        }
      })

      it("should parse CREATE TABLE with TTL", () => {
        const result = parseToAst(
          "CREATE TABLE trades (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY TTL 30 DAYS",
        )

        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "createTable") {
          expect(result.ast[0].ttl?.value).toBe(30)
          expect(result.ast[0].ttl?.unit).toBe("DAYS")
        }
      })

      it("should parse CREATE TABLE AS SELECT", () => {
        const result = parseToAst(
          "CREATE TABLE new_trades AS (SELECT * FROM trades)",
        )

        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "createTable") {
          expect(result.ast[0].asSelect).toBeDefined()
          expect(result.ast[0].asSelect?.type).toBe("select")
        }
      })

      it("should serialize CREATE TABLE back to SQL", () => {
        const result = parseToAst(
          "CREATE TABLE trades (symbol STRING, price DOUBLE)",
        )
        const sql = toSql(result.ast[0])
        expect(sql).toBe("CREATE TABLE trades (symbol STRING, price DOUBLE)")
      })

      it("should serialize CREATE TABLE with all options back to SQL", () => {
        const result = parseToAst(
          "CREATE TABLE trades (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY WAL",
        )
        const sql = toSql(result.ast[0])
        expect(sql).toContain("CREATE TABLE trades")
        expect(sql).toContain("TIMESTAMP(ts)")
        expect(sql).toContain("PARTITION BY DAY")
        expect(sql).toContain("WAL")
      })

      // --- SYMBOL column attributes (Chunk 4) ---

      // From QuestDB docs: SYMBOL with CAPACITY
      it("should parse SYMBOL column with CAPACITY", () => {
        const result = parseToAst(
          "CREATE TABLE trades (symbol SYMBOL CAPACITY 256, price DOUBLE, ts TIMESTAMP) TIMESTAMP(ts)",
        )
        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "createTable") {
          expect(result.ast[0].columns?.[0].dataType).toBe("SYMBOL")
          expect(result.ast[0].columns?.[0].symbolCapacity).toBe(256)
        }
      })

      // From QuestDB docs: SYMBOL with NOCACHE
      it("should parse SYMBOL column with NOCACHE", () => {
        const result = parseToAst(
          "CREATE TABLE trades (symbol SYMBOL CAPACITY 256 NOCACHE, ts TIMESTAMP) TIMESTAMP(ts)",
        )
        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "createTable") {
          expect(result.ast[0].columns?.[0].symbolCapacity).toBe(256)
          expect(result.ast[0].columns?.[0].cache).toBe(false)
        }
      })

      it("should parse SYMBOL column with CACHE", () => {
        const result = parseToAst(
          "CREATE TABLE trades (symbol SYMBOL CACHE, ts TIMESTAMP) TIMESTAMP(ts)",
        )
        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "createTable") {
          expect(result.ast[0].columns?.[0].cache).toBe(true)
        }
      })

      // From QuestDB docs: SYMBOL with inline INDEX
      it("should parse SYMBOL column with INDEX", () => {
        const result = parseToAst(
          "CREATE TABLE trades (symbol SYMBOL INDEX, ts TIMESTAMP) TIMESTAMP(ts)",
        )
        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "createTable") {
          expect(result.ast[0].columns?.[0].indexed).toBe(true)
        }
      })

      it("should parse SYMBOL column with INDEX CAPACITY", () => {
        const result = parseToAst(
          "CREATE TABLE trades (symbol SYMBOL INDEX CAPACITY 65536, ts TIMESTAMP) TIMESTAMP(ts)",
        )
        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "createTable") {
          expect(result.ast[0].columns?.[0].indexed).toBe(true)
          expect(result.ast[0].columns?.[0].indexCapacity).toBe(65536)
        }
      })

      // From docs: complete SYMBOL column definition
      it("should parse full SYMBOL column: CAPACITY + NOCACHE + INDEX + CAPACITY", () => {
        const result = parseToAst(
          "CREATE TABLE trades (symbol SYMBOL CAPACITY 256 NOCACHE INDEX CAPACITY 65536, ts TIMESTAMP) TIMESTAMP(ts)",
        )
        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "createTable") {
          const col = result.ast[0].columns?.[0]
          expect(col?.dataType).toBe("SYMBOL")
          expect(col?.symbolCapacity).toBe(256)
          expect(col?.cache).toBe(false)
          expect(col?.indexed).toBe(true)
          expect(col?.indexCapacity).toBe(65536)
        }
      })

      // From docs: CREATE TABLE with DEDUP
      it("should parse CREATE TABLE with DEDUP UPSERT KEYS", () => {
        const result = parseToAst(
          "CREATE TABLE trades (ts TIMESTAMP, symbol SYMBOL, price DOUBLE) TIMESTAMP(ts) PARTITION BY DAY WAL DEDUP UPSERT KEYS(ts, symbol)",
        )
        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "createTable") {
          expect(result.ast[0].dedupKeys).toEqual(["ts", "symbol"])
        }
      })

      // From docs: CREATE TABLE with IN VOLUME
      it("should parse CREATE TABLE with IN VOLUME", () => {
        const result = parseToAst(
          "CREATE TABLE trades (ts TIMESTAMP, price DOUBLE) TIMESTAMP(ts) PARTITION BY DAY IN VOLUME 'secondary'",
        )
        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "createTable") {
          expect(result.ast[0].volume).toBe("secondary")
        }
      })

      // CREATE TABLE LIKE
      it("should parse CREATE TABLE (LIKE other_table)", () => {
        const result = parseToAst("CREATE TABLE new_table (LIKE my_table)")
        expect(result.errors).toHaveLength(0)
        expect(result.ast[0].type).toBe("createTable")
        if (result.ast[0].type === "createTable") {
          expect(result.ast[0].table.parts).toEqual(["new_table"])
          expect(result.ast[0].like?.parts).toEqual(["my_table"])
        }
      })

      it("should parse CREATE TABLE with quoted name and LIKE", () => {
        const result = parseToAst("CREATE TABLE 'my_table' (LIKE other_table)")
        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "createTable") {
          expect(result.ast[0].table.parts).toEqual(["my_table"])
          expect(result.ast[0].like?.parts).toEqual(["other_table"])
        }
      })

      // Complete example from docs
      it("should parse complete CREATE TABLE with all features", () => {
        const result = parseToAst(
          "CREATE TABLE trades (ts TIMESTAMP, symbol SYMBOL CAPACITY 256 NOCACHE INDEX, side SYMBOL CAPACITY 10 CACHE, price DOUBLE, amount DOUBLE) TIMESTAMP(ts) PARTITION BY DAY TTL 90 DAYS WAL DEDUP UPSERT KEYS(ts, symbol)",
        )
        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "createTable") {
          expect(result.ast[0].columns).toHaveLength(5)
          expect(result.ast[0].partitionBy).toBe("DAY")
          expect(result.ast[0].ttl?.value).toBe(90)
          expect(result.ast[0].ttl?.unit).toBe("DAYS")
          expect(result.ast[0].wal).toBe(true)
          expect(result.ast[0].dedupKeys).toEqual(["ts", "symbol"])
        }
      })

      // SYMBOL column serialization round-trip
      it("should serialize SYMBOL column attributes back to SQL", () => {
        const result = parseToAst(
          "CREATE TABLE trades (symbol SYMBOL CAPACITY 256 NOCACHE INDEX CAPACITY 65536, ts TIMESTAMP) TIMESTAMP(ts)",
        )
        const sql = toSql(result.ast[0])
        expect(sql).toContain(
          "SYMBOL CAPACITY 256 NOCACHE INDEX CAPACITY 65536",
        )
      })
    })

    describe("ALTER TABLE", () => {
      it("should parse ALTER TABLE ADD COLUMN", () => {
        const result = parseToAst("ALTER TABLE trades ADD COLUMN volume LONG")

        expect(result.errors).toHaveLength(0)
        expect(result.ast[0].type).toBe("alterTable")
        if (result.ast[0].type === "alterTable") {
          expect(result.ast[0].table.parts).toEqual(["trades"])
          expect(result.ast[0].action.actionType).toBe("addColumn")
        }
      })

      it("should parse ALTER TABLE ADD COLUMN IF NOT EXISTS", () => {
        const result = parseToAst(
          "ALTER TABLE trades ADD COLUMN IF NOT EXISTS volume LONG",
        )

        expect(result.errors).toHaveLength(0)
        if (
          result.ast[0].type === "alterTable" &&
          result.ast[0].action.actionType === "addColumn"
        ) {
          expect(result.ast[0].action.ifNotExists).toBe(true)
        }
      })

      it("should parse ALTER TABLE DROP COLUMN", () => {
        const result = parseToAst("ALTER TABLE trades DROP COLUMN volume")

        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "alterTable") {
          expect(result.ast[0].action.actionType).toBe("dropColumn")
          if (result.ast[0].action.actionType === "dropColumn") {
            expect(result.ast[0].action.columns).toEqual(["volume"])
          }
        }
      })

      it("should parse ALTER TABLE RENAME COLUMN", () => {
        const result = parseToAst(
          "ALTER TABLE trades RENAME COLUMN old_col TO new_col",
        )

        expect(result.errors).toHaveLength(0)
        if (
          result.ast[0].type === "alterTable" &&
          result.ast[0].action.actionType === "renameColumn"
        ) {
          expect(result.ast[0].action.oldName).toBe("old_col")
          expect(result.ast[0].action.newName).toBe("new_col")
        }
      })

      it("should parse ALTER TABLE ALTER COLUMN TYPE", () => {
        const result = parseToAst(
          "ALTER TABLE trades ALTER COLUMN price TYPE DOUBLE",
        )

        expect(result.errors).toHaveLength(0)
        if (
          result.ast[0].type === "alterTable" &&
          result.ast[0].action.actionType === "alterColumn"
        ) {
          expect(result.ast[0].action.column).toBe("price")
          expect(result.ast[0].action.alterType).toBe("type")
          expect(result.ast[0].action.newType).toBe("DOUBLE")
        }
      })

      it("should parse ALTER TABLE ALTER COLUMN ADD INDEX", () => {
        const result = parseToAst(
          "ALTER TABLE trades ALTER COLUMN symbol ADD INDEX",
        )

        expect(result.errors).toHaveLength(0)
        if (
          result.ast[0].type === "alterTable" &&
          result.ast[0].action.actionType === "alterColumn"
        ) {
          expect(result.ast[0].action.alterType).toBe("addIndex")
        }
      })

      // --- PARQUET clause in column definitions ---

      it("should parse CREATE TABLE with PARQUET(BLOOM_FILTER)", () => {
        const result = parseToAst(
          "CREATE TABLE t (a VARCHAR PARQUET(BLOOM_FILTER), ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY",
        )
        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "createTable") {
          const col = result.ast[0].columns?.[0]
          expect(col?.parquetConfig?.bloomFilter).toBe(true)
          expect(col?.parquetConfig?.encoding).toBeUndefined()
        }
      })

      it("should parse CREATE TABLE with PARQUET(encoding, BLOOM_FILTER)", () => {
        const result = parseToAst(
          "CREATE TABLE t (a INT PARQUET(DELTA_BINARY_PACKED, BLOOM_FILTER), ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY",
        )
        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "createTable") {
          const col = result.ast[0].columns?.[0]
          expect(col?.parquetConfig?.encoding).toBe("DELTA_BINARY_PACKED")
          expect(col?.parquetConfig?.bloomFilter).toBe(true)
        }
      })

      it("should parse CREATE TABLE with PARQUET(encoding, compression(level), BLOOM_FILTER)", () => {
        const result = parseToAst(
          "CREATE TABLE t (a INT PARQUET(DELTA_BINARY_PACKED, ZSTD(3), BLOOM_FILTER), ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY",
        )
        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "createTable") {
          const col = result.ast[0].columns?.[0]
          expect(col?.parquetConfig?.encoding).toBe("DELTA_BINARY_PACKED")
          expect(col?.parquetConfig?.compression).toBe("ZSTD")
          expect(col?.parquetConfig?.compressionLevel).toBe(3)
          expect(col?.parquetConfig?.bloomFilter).toBe(true)
        }
      })

      it("should parse CREATE TABLE with PARQUET(encoding only)", () => {
        const result = parseToAst(
          "CREATE TABLE t (a INT PARQUET(PLAIN), ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY",
        )
        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "createTable") {
          const col = result.ast[0].columns?.[0]
          expect(col?.parquetConfig?.encoding).toBe("PLAIN")
          expect(col?.parquetConfig?.compression).toBeUndefined()
          expect(col?.parquetConfig?.bloomFilter).toBeUndefined()
        }
      })

      it("should parse CREATE TABLE with PARQUET(encoding, compression)", () => {
        const result = parseToAst(
          "CREATE TABLE t (a DOUBLE PARQUET(PLAIN, SNAPPY), ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY",
        )
        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "createTable") {
          const col = result.ast[0].columns?.[0]
          expect(col?.parquetConfig?.encoding).toBe("PLAIN")
          expect(col?.parquetConfig?.compression).toBe("SNAPPY")
        }
      })

      it("should parse CREATE TABLE with PARQUET(encoding, compression(level))", () => {
        const result = parseToAst(
          "CREATE TABLE t (a DOUBLE PARQUET(PLAIN, GZIP(9)), ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY",
        )
        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "createTable") {
          const col = result.ast[0].columns?.[0]
          expect(col?.parquetConfig?.encoding).toBe("PLAIN")
          expect(col?.parquetConfig?.compression).toBe("GZIP")
          expect(col?.parquetConfig?.compressionLevel).toBe(9)
        }
      })

      it("should parse CREATE TABLE with PARQUET(default)", () => {
        const result = parseToAst(
          "CREATE TABLE t (ts TIMESTAMP, d DOUBLE PARQUET(default)) TIMESTAMP(ts) PARTITION BY DAY",
        )
        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "createTable") {
          const col = result.ast[0].columns?.[1]
          expect(col?.parquetConfig?.encoding).toBe("DEFAULT")
        }
      })

      it("should parse CREATE TABLE with multiple PARQUET columns", () => {
        const result = parseToAst(
          "CREATE TABLE t (ts TIMESTAMP, a INT PARQUET(DELTA_BINARY_PACKED, ZSTD(3), BLOOM_FILTER), b VARCHAR PARQUET(BLOOM_FILTER)) TIMESTAMP(ts) PARTITION BY DAY",
        )
        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "createTable") {
          expect(result.ast[0].columns?.[1].parquetConfig?.encoding).toBe(
            "DELTA_BINARY_PACKED",
          )
          expect(result.ast[0].columns?.[1].parquetConfig?.bloomFilter).toBe(
            true,
          )
          expect(result.ast[0].columns?.[2].parquetConfig?.bloomFilter).toBe(
            true,
          )
          expect(
            result.ast[0].columns?.[2].parquetConfig?.encoding,
          ).toBeUndefined()
        }
      })

      it("should parse CREATE TABLE with PARQUET(DELTA_LENGTH_BYTE_ARRAY, BLOOM_FILTER)", () => {
        const result = parseToAst(
          "CREATE TABLE t (ts TIMESTAMP, a INT PARQUET(BLOOM_FILTER), b VARCHAR PARQUET(DELTA_LENGTH_BYTE_ARRAY, BLOOM_FILTER), c DOUBLE) TIMESTAMP(ts) PARTITION BY DAY",
        )
        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "createTable") {
          expect(result.ast[0].columns?.[2].parquetConfig?.encoding).toBe(
            "DELTA_LENGTH_BYTE_ARRAY",
          )
          // Column without PARQUET
          expect(result.ast[0].columns?.[3].parquetConfig).toBeUndefined()
        }
      })

      // --- ALTER TABLE ALTER COLUMN SET PARQUET ---

      it("should parse ALTER TABLE ALTER COLUMN SET PARQUET(BLOOM_FILTER)", () => {
        const result = parseToAst(
          "ALTER TABLE t ALTER COLUMN c SET PARQUET(BLOOM_FILTER)",
        )
        expect(result.errors).toHaveLength(0)
        if (
          result.ast[0].type === "alterTable" &&
          result.ast[0].action.actionType === "alterColumn"
        ) {
          expect(result.ast[0].action.alterType).toBe("setParquet")
          expect(result.ast[0].action.parquetConfig?.bloomFilter).toBe(true)
        }
      })

      it("should parse ALTER TABLE ALTER COLUMN SET PARQUET(encoding, compression(level), BLOOM_FILTER)", () => {
        const result = parseToAst(
          "ALTER TABLE t ALTER COLUMN i SET PARQUET(DELTA_BINARY_PACKED, ZSTD(3), BLOOM_FILTER)",
        )
        expect(result.errors).toHaveLength(0)
        if (
          result.ast[0].type === "alterTable" &&
          result.ast[0].action.actionType === "alterColumn"
        ) {
          expect(result.ast[0].action.alterType).toBe("setParquet")
          expect(result.ast[0].action.parquetConfig?.encoding).toBe(
            "DELTA_BINARY_PACKED",
          )
          expect(result.ast[0].action.parquetConfig?.compression).toBe("ZSTD")
          expect(result.ast[0].action.parquetConfig?.compressionLevel).toBe(3)
          expect(result.ast[0].action.parquetConfig?.bloomFilter).toBe(true)
        }
      })

      it("should parse ALTER TABLE ALTER COLUMN SET PARQUET(default)", () => {
        const result = parseToAst(
          "ALTER TABLE t ALTER COLUMN a SET PARQUET(default)",
        )
        expect(result.errors).toHaveLength(0)
        if (
          result.ast[0].type === "alterTable" &&
          result.ast[0].action.actionType === "alterColumn"
        ) {
          expect(result.ast[0].action.alterType).toBe("setParquet")
          expect(result.ast[0].action.parquetConfig?.encoding).toBe("DEFAULT")
        }
      })

      it("should parse ALTER TABLE ALTER COLUMN SET PARQUET(default, UNCOMPRESSED)", () => {
        const result = parseToAst(
          "ALTER TABLE t ALTER COLUMN d SET PARQUET(default, UNCOMPRESSED)",
        )
        expect(result.errors).toHaveLength(0)
        if (
          result.ast[0].type === "alterTable" &&
          result.ast[0].action.actionType === "alterColumn"
        ) {
          expect(result.ast[0].action.parquetConfig?.encoding).toBe("DEFAULT")
          expect(result.ast[0].action.parquetConfig?.compression).toBe(
            "UNCOMPRESSED",
          )
        }
      })

      it("should parse ALTER TABLE ALTER COLUMN SET PARQUET(default, UNCOMPRESSED, BLOOM_FILTER)", () => {
        const result = parseToAst(
          "ALTER TABLE t ALTER COLUMN i SET PARQUET(default, UNCOMPRESSED, BLOOM_FILTER)",
        )
        expect(result.errors).toHaveLength(0)
        if (
          result.ast[0].type === "alterTable" &&
          result.ast[0].action.actionType === "alterColumn"
        ) {
          expect(result.ast[0].action.parquetConfig?.encoding).toBe("DEFAULT")
          expect(result.ast[0].action.parquetConfig?.compression).toBe(
            "UNCOMPRESSED",
          )
          expect(result.ast[0].action.parquetConfig?.bloomFilter).toBe(true)
        }
      })

      // --- PARQUET roundtrips ---

      it("should roundtrip CREATE TABLE with PARQUET columns", () => {
        const sql =
          "CREATE TABLE t (ts TIMESTAMP, a INT PARQUET(DELTA_BINARY_PACKED, ZSTD(3), BLOOM_FILTER), b VARCHAR PARQUET(BLOOM_FILTER)) TIMESTAMP(ts) PARTITION BY DAY"
        const result = parseToAst(sql)
        expect(result.errors).toHaveLength(0)
        const regenerated = toSql(result.ast[0])
        const reparsed = parseToAst(regenerated)
        expect(reparsed.errors).toHaveLength(0)
        expect(reparsed.ast[0]).toEqual(result.ast[0])
      })

      it("should roundtrip ALTER TABLE ALTER COLUMN SET PARQUET", () => {
        const sql =
          "ALTER TABLE t ALTER COLUMN i SET PARQUET(DELTA_BINARY_PACKED, ZSTD(3), BLOOM_FILTER)"
        const result = parseToAst(sql)
        expect(result.errors).toHaveLength(0)
        const regenerated = toSql(result.ast[0])
        const reparsed = parseToAst(regenerated)
        expect(reparsed.errors).toHaveLength(0)
        expect(reparsed.ast[0]).toEqual(result.ast[0])
      })

      it("should parse ALTER TABLE DROP PARTITION", () => {
        const result = parseToAst(
          "ALTER TABLE trades DROP PARTITION LIST '2023-01-01', '2023-01-02'",
        )

        expect(result.errors).toHaveLength(0)
        if (
          result.ast[0].type === "alterTable" &&
          result.ast[0].action.actionType === "dropPartition"
        ) {
          expect(result.ast[0].action.partitions).toEqual([
            "2023-01-01",
            "2023-01-02",
          ])
        }
      })

      it("should parse ALTER TABLE SQUASH PARTITIONS", () => {
        const result = parseToAst("ALTER TABLE trades SQUASH PARTITIONS")

        expect(result.errors).toHaveLength(0)
        if (result.ast[0].type === "alterTable") {
          expect(result.ast[0].action.actionType).toBe("squashPartitions")
        }
      })

      it("should serialize ALTER TABLE back to SQL", () => {
        const result = parseToAst("ALTER TABLE trades ADD COLUMN volume LONG")
        const sql = toSql(result.ast[0])
        expect(sql).toBe("ALTER TABLE trades ADD COLUMN volume LONG")
      })

      it("should serialize ALTER TABLE RENAME COLUMN back to SQL", () => {
        const result = parseToAst(
          "ALTER TABLE trades RENAME COLUMN old_col TO new_col",
        )
        const sql = toSql(result.ast[0])
        expect(sql).toBe("ALTER TABLE trades RENAME COLUMN old_col TO new_col")
      })
    })

    describe("STORAGE POLICY", () => {
      describe("CREATE TABLE", () => {
        it("parses CREATE TABLE with a single TO PARQUET clause", () => {
          const result = parseToAst(
            "CREATE TABLE t (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY STORAGE POLICY(TO PARQUET 3d)",
          )
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "createTable") {
            expect(result.ast[0].storagePolicy?.toParquet).toEqual({
              value: 3,
              unit: "DAYS",
            })
            expect(result.ast[0].storagePolicy?.toRemote).toBeUndefined()
          }
        })

        it("parses a single TO REMOTE clause", () => {
          const result = parseToAst(
            "CREATE TABLE t (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY STORAGE POLICY(TO REMOTE 30 DAYS)",
          )
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "createTable") {
            expect(result.ast[0].storagePolicy?.toRemote).toEqual({
              value: 30,
              unit: "DAYS",
            })
            expect(result.ast[0].storagePolicy?.toParquet).toBeUndefined()
          }
        })

        it("parses all four clauses in canonical order", () => {
          const result = parseToAst(
            "CREATE TABLE t (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY STORAGE POLICY(TO PARQUET 3d, TO REMOTE 10d, DROP LOCAL 1M, DROP REMOTE 30d)",
          )
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "createTable") {
            const sp = result.ast[0].storagePolicy
            expect(sp?.toParquet).toEqual({ value: 3, unit: "DAYS" })
            expect(sp?.toRemote).toEqual({ value: 10, unit: "DAYS" })
            expect(sp?.dropLocal).toEqual({ value: 1, unit: "MONTHS" })
            expect(sp?.dropRemote).toEqual({ value: 30, unit: "DAYS" })
          }
        })

        it("rejects the removed DROP NATIVE clause", () => {
          const result = parseToAst(
            "CREATE TABLE t (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY STORAGE POLICY(DROP NATIVE 3 DAYS)",
          )
          expect(result.errors.length).toBeGreaterThan(0)
        })

        it("accepts clauses in arbitrary order and toSql normalizes", () => {
          const result = parseToAst(
            "CREATE TABLE t (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY STORAGE POLICY(DROP LOCAL 1M, TO PARQUET 3d, TO REMOTE 10d)",
          )
          expect(result.errors).toHaveLength(0)
          const sql = toSql(result.ast[0])
          expect(sql).toContain(
            "STORAGE POLICY(TO PARQUET 3 DAYS, TO REMOTE 10 DAYS, DROP LOCAL 1 MONTH)",
          )
        })

        it("emits singular units for value 1, plural otherwise (matches SHOW CREATE)", () => {
          const singular = toSql(
            parseToAst(
              "CREATE TABLE t (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY TTL 1 MONTH",
            ).ast[0],
          )
          expect(singular).toContain("TTL 1 MONTH")
          expect(singular).not.toContain("TTL 1 MONTHS")

          const plural = toSql(
            parseToAst(
              "CREATE TABLE t (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY TTL 3 MONTHS",
            ).ast[0],
          )
          expect(plural).toContain("TTL 3 MONTHS")
        })

        it("rejects an empty STORAGE POLICY() — at least one clause required", () => {
          // QuestDB enforces this at parse time (EntSqlCompilerImpl):
          //   "at least one storage policy clause is required"
          const result = parseToAst(
            "CREATE TABLE t (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY STORAGE POLICY()",
          )
          expect(result.errors.length).toBeGreaterThan(0)
          expect(result.errors[0].message).toContain(
            "at least one storage policy clause is required",
          )
        })

        it("rejects duplicate clauses (matches server: 'duplicate ... in storage policy')", () => {
          const cases: Array<[string, string]> = [
            [
              "CREATE TABLE t (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY STORAGE POLICY(TO PARQUET 1d, TO PARQUET 2d)",
              "duplicate 'TO PARQUET' in storage policy",
            ],
            [
              "CREATE TABLE t (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY STORAGE POLICY(TO REMOTE 1d, TO REMOTE 2d)",
              "duplicate 'TO REMOTE' in storage policy",
            ],
            [
              "CREATE TABLE t (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY STORAGE POLICY(DROP LOCAL 1d, DROP LOCAL 2d)",
              "duplicate 'DROP LOCAL' in storage policy",
            ],
            [
              "CREATE TABLE t (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY STORAGE POLICY(DROP REMOTE 1d, DROP REMOTE 2d)",
              "duplicate 'DROP REMOTE' in storage policy",
            ],
          ]
          for (const [sql, expectedMessage] of cases) {
            const result = parseToAst(sql)
            expect(result.errors.length).toBeGreaterThan(0)
            expect(result.errors[0].message).toContain(expectedMessage)
          }
        })

        it("rejects STORAGE POLICY without parentheses", () => {
          const result = parseToAst(
            "CREATE TABLE t (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY STORAGE POLICY",
          )
          expect(result.errors.length).toBeGreaterThan(0)
        })

        it("rejects TTL + STORAGE POLICY together (mutually exclusive in QuestDB)", () => {
          // QuestDB rejects this with
          //   "Cannot set storage policy, please, remove TTL settings"
          const result = parseToAst(
            "CREATE TABLE t (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY TTL 7 DAYS STORAGE POLICY(TO PARQUET 3d) WAL",
          )
          expect(result.errors.length).toBeGreaterThan(0)
          expect(result.errors[0].message).toContain(
            "Cannot set storage policy, please, remove TTL settings",
          )
        })

        it("rejects CREATE MATERIALIZED VIEW with TTL + STORAGE POLICY", () => {
          const result = parseToAst(
            "CREATE MATERIALIZED VIEW mv AS (SELECT ts FROM t SAMPLE BY 1h) PARTITION BY DAY TTL 10d STORAGE POLICY(TO PARQUET 3d)",
          )
          expect(result.errors.length).toBeGreaterThan(0)
          expect(result.errors[0].message).toContain(
            "Cannot set storage policy, please, remove TTL settings",
          )
        })

        it("accepts TTL value of 0 (syntax-only; server-side rejection)", () => {
          const result = parseToAst(
            "CREATE TABLE t (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY STORAGE POLICY(TO PARQUET 0d)",
          )
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "createTable") {
            expect(result.ast[0].storagePolicy?.toParquet).toEqual({
              value: 0,
              unit: "DAYS",
            })
          }
        })

        it("accepts NumberLiteral + unit form for clause TTLs", () => {
          const result = parseToAst(
            "CREATE TABLE t (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY STORAGE POLICY(TO PARQUET 3 DAYS, TO REMOTE 2 WEEKS)",
          )
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "createTable") {
            expect(result.ast[0].storagePolicy?.toParquet).toEqual({
              value: 3,
              unit: "DAYS",
            })
            expect(result.ast[0].storagePolicy?.toRemote).toEqual({
              value: 2,
              unit: "WEEKS",
            })
          }
        })

        it("accepts DROP REMOTE (parser is syntax-only; server rejects)", () => {
          const result = parseToAst(
            "CREATE TABLE t (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY STORAGE POLICY(DROP REMOTE 30d)",
          )
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "createTable") {
            expect(result.ast[0].storagePolicy?.dropRemote).toEqual({
              value: 30,
              unit: "DAYS",
            })
          }
        })
      })

      describe("CREATE MATERIALIZED VIEW", () => {
        it("parses CREATE MATERIALIZED VIEW with STORAGE POLICY", () => {
          const result = parseToAst(
            "CREATE MATERIALIZED VIEW mv AS (SELECT ts, avg(price) FROM trades SAMPLE BY 1h) PARTITION BY DAY STORAGE POLICY(TO PARQUET 7d, TO REMOTE 14d)",
          )
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "createMaterializedView") {
            expect(result.ast[0].storagePolicy?.toParquet).toEqual({
              value: 7,
              unit: "DAYS",
            })
            expect(result.ast[0].storagePolicy?.toRemote).toEqual({
              value: 14,
              unit: "DAYS",
            })
          }
        })
      })

      describe("ALTER TABLE", () => {
        it("parses SET STORAGE POLICY with three clauses (1M = MONTHS)", () => {
          const result = parseToAst(
            "ALTER TABLE abc SET STORAGE POLICY(TO PARQUET 7d, TO REMOTE 14d, DROP LOCAL 1M)",
          )
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "alterTable") {
            const action = result.ast[0].action
            expect(action.actionType).toBe("setStoragePolicy")
            if (action.actionType === "setStoragePolicy") {
              expect(action.policy.toParquet).toEqual({
                value: 7,
                unit: "DAYS",
              })
              expect(action.policy.toRemote).toEqual({
                value: 14,
                unit: "DAYS",
              })
              expect(action.policy.dropLocal).toEqual({
                value: 1,
                unit: "MONTHS",
              })
            }
          }
        })

        it("treats lowercase 1m the same as 1M (MONTHS) per QuestDB semantics", () => {
          const result = parseToAst(
            "ALTER TABLE abc SET STORAGE POLICY(DROP LOCAL 1m)",
          )
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "alterTable") {
            const action = result.ast[0].action
            if (action.actionType === "setStoragePolicy") {
              expect(action.policy.dropLocal).toEqual({
                value: 1,
                unit: "MONTHS",
              })
            }
          }
        })

        it("rejects SET STORAGE POLICY() — at least one clause required", () => {
          const result = parseToAst("ALTER TABLE abc SET STORAGE POLICY()")
          expect(result.errors.length).toBeGreaterThan(0)
          expect(result.errors[0].message).toContain(
            "at least one storage policy clause is required",
          )
        })

        it("parses DROP STORAGE POLICY", () => {
          const result = parseToAst("ALTER TABLE abc DROP STORAGE POLICY")
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "alterTable") {
            expect(result.ast[0].action.actionType).toBe("dropStoragePolicy")
          }
        })

        it("parses ENABLE STORAGE POLICY", () => {
          const result = parseToAst("ALTER TABLE abc ENABLE STORAGE POLICY")
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "alterTable") {
            expect(result.ast[0].action.actionType).toBe("enableStoragePolicy")
          }
        })

        it("parses DISABLE STORAGE POLICY", () => {
          const result = parseToAst("ALTER TABLE abc DISABLE STORAGE POLICY")
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "alterTable") {
            expect(result.ast[0].action.actionType).toBe("disableStoragePolicy")
          }
        })

        it("does not regress ALTER TABLE DROP COLUMN", () => {
          const result = parseToAst("ALTER TABLE trades DROP COLUMN volume")
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "alterTable") {
            expect(result.ast[0].action.actionType).toBe("dropColumn")
          }
        })

        it("does not regress ALTER TABLE DROP PARTITION LIST", () => {
          const result = parseToAst(
            "ALTER TABLE trades DROP PARTITION LIST '2024-01-01'",
          )
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "alterTable") {
            expect(result.ast[0].action.actionType).toBe("dropPartition")
          }
        })
      })

      describe("ALTER MATERIALIZED VIEW", () => {
        it("parses ALTER MATERIALIZED VIEW SET STORAGE POLICY", () => {
          const result = parseToAst(
            "ALTER MATERIALIZED VIEW mv SET STORAGE POLICY(TO PARQUET 7d, TO REMOTE 14d)",
          )
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "alterMaterializedView") {
            const action = result.ast[0].action
            expect(action.actionType).toBe("setStoragePolicy")
          }
        })

        it("parses ALTER MATERIALIZED VIEW DROP STORAGE POLICY", () => {
          const result = parseToAst(
            "ALTER MATERIALIZED VIEW mv DROP STORAGE POLICY",
          )
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "alterMaterializedView") {
            expect(result.ast[0].action.actionType).toBe("dropStoragePolicy")
          }
        })

        it("parses ALTER MATERIALIZED VIEW ENABLE/DISABLE STORAGE POLICY", () => {
          const r1 = parseToAst(
            "ALTER MATERIALIZED VIEW mv ENABLE STORAGE POLICY",
          )
          expect(r1.errors).toHaveLength(0)
          if (r1.ast[0].type === "alterMaterializedView") {
            expect(r1.ast[0].action.actionType).toBe("enableStoragePolicy")
          }
          const r2 = parseToAst(
            "ALTER MATERIALIZED VIEW mv DISABLE STORAGE POLICY",
          )
          expect(r2.errors).toHaveLength(0)
          if (r2.ast[0].type === "alterMaterializedView") {
            expect(r2.ast[0].action.actionType).toBe("disableStoragePolicy")
          }
        })
      })

      describe("Error cases", () => {
        it("rejects SET STORAGE POLICY without parentheses", () => {
          const result = parseToAst("ALTER TABLE abc SET STORAGE POLICY")
          expect(result.errors.length).toBeGreaterThan(0)
        })

        it("rejects clause with TO but missing PARQUET", () => {
          const result = parseToAst("ALTER TABLE abc SET STORAGE POLICY(TO 3d)")
          expect(result.errors.length).toBeGreaterThan(0)
        })

        it("rejects unknown clause keyword (not TO/DROP)", () => {
          const result = parseToAst(
            "ALTER TABLE t SET STORAGE POLICY(invalid 1d)",
          )
          expect(result.errors.length).toBeGreaterThan(0)
        })

        it("rejects DROP with unknown target (not NATIVE/LOCAL/REMOTE)", () => {
          const result = parseToAst(
            "ALTER TABLE t SET STORAGE POLICY(DROP invalid 1d)",
          )
          expect(result.errors.length).toBeGreaterThan(0)
        })

        it("rejects unbalanced STORAGE POLICY parens", () => {
          const result = parseToAst(
            "ALTER TABLE t SET STORAGE POLICY(TO PARQUET 1d",
          )
          expect(result.errors.length).toBeGreaterThan(0)
        })

        it("rejects SET STORAGE POLICY with no parens at all", () => {
          const result = parseToAst(
            "ALTER TABLE t SET STORAGE POLICY TO PARQUET 1d",
          )
          expect(result.errors.length).toBeGreaterThan(0)
        })

        it("rejects CREATE TABLE STORAGE POLICY missing opening paren", () => {
          const result = parseToAst(
            "CREATE TABLE t (x LONG, ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY STORAGE POLICY WAL",
          )
          expect(result.errors.length).toBeGreaterThan(0)
        })
      })

      describe("TTL shortform in mat-view DDL", () => {
        it("parses CREATE MATERIALIZED VIEW with TTL DurationLiteral", () => {
          const result = parseToAst(
            "CREATE MATERIALIZED VIEW mv AS (SELECT ts, avg(x) FROM t SAMPLE BY 1h) PARTITION BY DAY TTL 10d",
          )
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "createMaterializedView") {
            expect(result.ast[0].ttl).toEqual({ value: 10, unit: "DAYS" })
          }
        })

        it("parses CREATE MATERIALIZED VIEW with TTL <number> <singular-unit>", () => {
          const result = parseToAst(
            "CREATE MATERIALIZED VIEW mv AS (SELECT ts FROM t SAMPLE BY 1h) PARTITION BY DAY TTL 1 YEAR",
          )
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "createMaterializedView") {
            expect(result.ast[0].ttl).toEqual({ value: 1, unit: "YEARS" })
          }
        })
      })

      describe("CREATE MATERIALIZED VIEW — full feature set", () => {
        it("parses WITH BASE, post-AS INDEX, STORAGE POLICY, IN VOLUME", () => {
          const result = parseToAst(
            "CREATE MATERIALIZED VIEW v WITH BASE trades AS (SELECT ts, k, avg(v) FROM trades SAMPLE BY 30s), INDEX (k CAPACITY 1024) PARTITION BY DAY STORAGE POLICY(TO PARQUET 10d, TO REMOTE 1M, DROP LOCAL 3M) IN VOLUME vol1",
          )
          expect(result.errors).toHaveLength(0)
          const stmt = result.ast[0]
          if (stmt.type === "createMaterializedView") {
            expect(stmt.baseTable?.parts).toEqual(["trades"])
            const indexes = stmt.indexes ?? []
            expect(indexes).toHaveLength(1)
            expect(indexes[0].column.parts).toEqual(["k"])
            expect(indexes[0].capacity).toBe(1024)
            expect(stmt.partitionBy).toBe("DAY")
            expect(stmt.storagePolicy?.toParquet).toEqual({
              value: 10,
              unit: "DAYS",
            })
            expect(stmt.storagePolicy?.toRemote).toEqual({
              value: 1,
              unit: "MONTHS",
            })
            expect(stmt.storagePolicy?.dropLocal).toEqual({
              value: 3,
              unit: "MONTHS",
            })
            expect(stmt.volume).toBe("vol1")
          }
        })

        it("parses multiple post-AS INDEX clauses", () => {
          const result = parseToAst(
            "CREATE MATERIALIZED VIEW v AS (SELECT ts, a, b FROM t SAMPLE BY 1h), INDEX (a), INDEX (b CAPACITY 512) PARTITION BY DAY",
          )
          expect(result.errors).toHaveLength(0)
          const stmt = result.ast[0]
          if (stmt.type === "createMaterializedView") {
            const indexes = stmt.indexes ?? []
            expect(indexes).toHaveLength(2)
            expect(indexes[0].column.parts).toEqual(["a"])
            expect(indexes[0].capacity).toBeUndefined()
            expect(indexes[1].column.parts).toEqual(["b"])
            expect(indexes[1].capacity).toBe(512)
          }
        })
      })

      describe("STORAGE POLICY TTL units (narrow grammar)", () => {
        it("accepts HOUR/DAY/WEEK/MONTH/YEAR long-form units and normalizes to plural", () => {
          // Singular forms must normalize to plural so the AST satisfies
          // the declared `"HOURS" | "DAYS" | ...` union.
          const cases: Array<
            [string, "HOURS" | "DAYS" | "WEEKS" | "MONTHS" | "YEARS"]
          > = [
            ["HOUR", "HOURS"],
            ["DAY", "DAYS"],
            ["WEEK", "WEEKS"],
            ["MONTH", "MONTHS"],
            ["YEAR", "YEARS"],
          ]
          for (const [input, expected] of cases) {
            const r = parseToAst(
              `ALTER TABLE t SET STORAGE POLICY(TO PARQUET 1 ${input})`,
            )
            expect(r.errors).toHaveLength(0)
            if (r.ast[0].type === "alterTable") {
              const action = r.ast[0].action
              if (action.actionType === "setStoragePolicy") {
                expect(action.policy.toParquet).toEqual({
                  value: 1,
                  unit: expected,
                })
              }
            }
          }
        })

        it("accepts HOURS/DAYS/WEEKS/MONTHS/YEARS plurals", () => {
          for (const unit of [
            "HOURS",
            "DAYS",
            "WEEKS",
            "MONTHS",
            "YEARS",
          ] as const) {
            const r = parseToAst(
              `ALTER TABLE t SET STORAGE POLICY(TO PARQUET 3 ${unit})`,
            )
            expect(r.errors).toHaveLength(0)
            if (r.ast[0].type === "alterTable") {
              const action = r.ast[0].action
              if (action.actionType === "setStoragePolicy") {
                expect(action.policy.toParquet).toEqual({
                  value: 3,
                  unit,
                })
              }
            }
          }
        })

        it("preserves underscores in non-TTL numeric positions (capacity, fromTxn, …)", () => {
          // tokenInt() helper strips `_` digit separators across the visitor.
          // Spot-check a few non-TTL paths where users might write `1_024`.
          const symbolCap = parseToAst(
            "CREATE TABLE t (s SYMBOL CAPACITY 1_024)",
          )
          expect(symbolCap.errors).toHaveLength(0)
          if (symbolCap.ast[0].type === "createTable") {
            expect(symbolCap.ast[0].columns?.[0]?.symbolCapacity).toBe(1024)
          }

          const alterCap = parseToAst(
            "ALTER TABLE t ALTER COLUMN s SYMBOL CAPACITY 4_096",
          )
          expect(alterCap.errors).toHaveLength(0)
          if (alterCap.ast[0].type === "alterTable") {
            const action = alterCap.ast[0].action
            if (
              action.actionType === "alterColumn" &&
              action.alterType === "symbolCapacity"
            ) {
              expect(action.capacity).toBe(4096)
            }
          }

          const resume = parseToAst("ALTER TABLE t RESUME WAL FROM TXN 12_345")
          expect(resume.errors).toHaveLength(0)
          if (resume.ast[0].type === "alterTable") {
            const action = resume.ast[0].action
            if (action.actionType === "resumeWal") {
              expect(action.fromTxn).toBe(12345)
            }
          }
        })

        it("preserves underscored numeric values through parse and toSql", () => {
          // QuestDB allows underscores as digit separators in numeric literals.
          // parseInt("1_000", 10) returns 1 — we strip underscores first.
          const cases: Array<[string, number, string]> = [
            [
              "ALTER TABLE t SET STORAGE POLICY(TO PARQUET 1_000 DAYS)",
              1000,
              "DAYS",
            ],
            [
              "ALTER TABLE t SET STORAGE POLICY(TO PARQUET 2_000 HOURS)",
              2000,
              "HOURS",
            ],
            [
              "ALTER TABLE t SET STORAGE POLICY(TO PARQUET 1_000d)",
              1000,
              "DAYS",
            ],
          ]
          for (const [sql, value, unit] of cases) {
            const r = parseToAst(sql)
            expect(r.errors).toHaveLength(0)
            if (r.ast[0].type === "alterTable") {
              const action = r.ast[0].action
              if (action.actionType === "setStoragePolicy") {
                expect(action.policy.toParquet).toEqual({ value, unit })
              }
            }
          }
        })

        it("rejects bare NumberLiteral without a unit", () => {
          // Per QuestDB: TTL must be either "<N> <unit>" or "<N><suffix>".
          // A bare number is rejected with "invalid unit, expected ...".
          const r = parseToAst("ALTER TABLE t SET STORAGE POLICY(TO PARQUET 1)")
          expect(r.errors.length).toBeGreaterThan(0)
        })

        it("rejects sub-day units (SECOND/MINUTE/MILLI/MICRO/NANO)", () => {
          for (const unit of [
            "SECOND",
            "MINUTE",
            "MILLISECOND",
            "MICROSECOND",
            "NANOSECOND",
          ]) {
            const r = parseToAst(
              `ALTER TABLE t SET STORAGE POLICY(TO PARQUET 1 ${unit})`,
            )
            expect(r.errors.length).toBeGreaterThan(0)
          }
        })
      })

      describe("STORAGE POLICY short-form duration units", () => {
        it("accepts canonical uppercase short forms 2Y / 2W / 2D / 1M / 12H", () => {
          const cases: Array<[string, { value: number; unit: string }]> = [
            [
              "ALTER TABLE t SET STORAGE POLICY(TO PARQUET 2Y)",
              { value: 2, unit: "YEARS" },
            ],
            [
              "ALTER TABLE t SET STORAGE POLICY(TO PARQUET 2W)",
              { value: 2, unit: "WEEKS" },
            ],
            [
              "ALTER TABLE t SET STORAGE POLICY(TO PARQUET 2D)",
              { value: 2, unit: "DAYS" },
            ],
            [
              "ALTER TABLE t SET STORAGE POLICY(TO PARQUET 1M)",
              { value: 1, unit: "MONTHS" },
            ],
            [
              "ALTER TABLE t SET STORAGE POLICY(TO PARQUET 12H)",
              { value: 12, unit: "HOURS" },
            ],
          ]
          for (const [sql, expected] of cases) {
            const r = parseToAst(sql)
            expect(r.errors).toHaveLength(0)
            if (r.ast[0].type === "alterTable") {
              const action = r.ast[0].action
              if (action.actionType === "setStoragePolicy") {
                expect(action.policy.toParquet).toEqual(expected)
              }
            }
          }
        })

        it("accepts lowercase short forms 2y / 2w / 2d (case-insensitive)", () => {
          for (const tok of ["2y", "2w", "2d", "1m", "12h"]) {
            const r = parseToAst(
              `ALTER TABLE t SET STORAGE POLICY(TO PARQUET ${tok})`,
            )
            expect(r.errors).toHaveLength(0)
          }
        })
      })

      describe("CREATE TABLE — full storage policy variants", () => {
        it("parses IF NOT EXISTS + STORAGE POLICY + WAL", () => {
          const result = parseToAst(
            "CREATE TABLE IF NOT EXISTS trades (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY STORAGE POLICY(TO PARQUET 1d) WAL",
          )
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "createTable") {
            expect(result.ast[0].ifNotExists).toBe(true)
            expect(result.ast[0].storagePolicy?.toParquet).toEqual({
              value: 1,
              unit: "DAYS",
            })
            expect(result.ast[0].wal).toBe(true)
          }
        })

        it("parses STORAGE POLICY followed by OWNED BY", () => {
          const result = parseToAst(
            "CREATE TABLE t (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY STORAGE POLICY(TO PARQUET 1d) WAL OWNED BY 'group1'",
          )
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "createTable") {
            expect(result.ast[0].storagePolicy?.toParquet).toEqual({
              value: 1,
              unit: "DAYS",
            })
            expect(result.ast[0].ownedBy).toBe("group1")
          }
        })

        it("parses TO PARQUET + TO REMOTE followed by OWNED BY (reported repro)", () => {
          const result = parseToAst(
            "CREATE TABLE 'corporate_bonds' (ts TIMESTAMP, isin SYMBOL, price DOUBLE) timestamp(ts) PARTITION BY DAY STORAGE POLICY(TO PARQUET 3 DAYS, TO REMOTE 30 DAYS) OWNED BY 'admin'",
          )
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "createTable") {
            expect(result.ast[0].storagePolicy?.toParquet).toEqual({
              value: 3,
              unit: "DAYS",
            })
            expect(result.ast[0].storagePolicy?.toRemote).toEqual({
              value: 30,
              unit: "DAYS",
            })
            expect(result.ast[0].ownedBy).toBe("admin")
          }
        })
      })

      describe("storage_policies (Enterprise view)", () => {
        it("parses SELECT * FROM storage_policies", () => {
          const result = parseToAst("SELECT * FROM storage_policies")
          expect(result.errors).toHaveLength(0)
          expect(result.ast[0].type).toBe("select")
        })
      })

      describe("Identifier compatibility", () => {
        it("permits local/remote/native as bare column names", () => {
          const result = parseToAst(
            "CREATE TABLE t (local INT, remote INT, native INT)",
          )
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "createTable") {
            expect(result.ast[0].columns?.map((c) => c.name)).toEqual([
              "local",
              "remote",
              "native",
            ])
          }
        })

        it("permits local/remote/native in SELECT projections", () => {
          const result = parseToAst("SELECT local, remote, native FROM t")
          expect(result.errors).toHaveLength(0)
        })

        it("permits storage/policy as bare column names", () => {
          const result = parseToAst("CREATE TABLE t (storage INT, policy INT)")
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "createTable") {
            expect(result.ast[0].columns?.map((c) => c.name)).toEqual([
              "storage",
              "policy",
            ])
          }
        })

        it("permits storage/policy in SELECT projections and WHERE", () => {
          const r1 = parseToAst("SELECT storage, policy FROM t")
          expect(r1.errors).toHaveLength(0)
          const r2 = parseToAst("SELECT * FROM t WHERE policy = 'a'")
          expect(r2.errors).toHaveLength(0)
          const r3 = parseToAst("SELECT t.storage, t.policy FROM t")
          expect(r3.errors).toHaveLength(0)
        })
      })

      describe("Decimal DurationLiteral in TTL contexts", () => {
        it("parses fractional durations (e.g. 1.5d) without misleading error", () => {
          const result = parseToAst(
            "ALTER TABLE t SET STORAGE POLICY(TO PARQUET 1.5d)",
          )
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "alterTable") {
            const action = result.ast[0].action
            if (action.actionType === "setStoragePolicy") {
              expect(action.policy.toParquet).toEqual({
                value: 1.5,
                unit: "DAYS",
              })
            }
          }
        })

        it("parses 0.5h (CREATE TABLE TTL) as fractional HOURS", () => {
          const result = parseToAst(
            "CREATE TABLE t (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY HOUR TTL 0.5h",
          )
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "createTable") {
            expect(result.ast[0].ttl).toEqual({ value: 0.5, unit: "HOURS" })
          }
        })

        it("keeps exponent and fractional long-form values faithful", () => {
          // parseInt would silently read 1e9 as 1 and .5 as NaN
          const r1 = parseToAst(
            "CREATE TABLE t (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY STORAGE POLICY(TO REMOTE 1e9 DAYS)",
          )
          expect(r1.errors).toHaveLength(0)
          if (r1.ast[0].type === "createTable") {
            expect(r1.ast[0].storagePolicy?.toRemote).toEqual({
              value: 1_000_000_000,
              unit: "DAYS",
            })
          }
          const r2 = parseToAst(
            "CREATE TABLE t (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY STORAGE POLICY(TO PARQUET .5 DAYS)",
          )
          expect(r2.errors).toHaveLength(0)
          if (r2.ast[0].type === "createTable") {
            expect(r2.ast[0].storagePolicy?.toParquet).toEqual({
              value: 0.5,
              unit: "DAYS",
            })
          }
        })

        it("keeps underscore digit separators faithful in long-form values", () => {
          const result = parseToAst(
            "CREATE TABLE t (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY TTL 1_000 DAYS",
          )
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "createTable") {
            expect(result.ast[0].ttl).toEqual({ value: 1000, unit: "DAYS" })
          }
        })
      })

      describe("Lowercase duration unit 'm' (MONTHS)", () => {
        it("parses CREATE TABLE TTL 1m as MONTHS", () => {
          const result = parseToAst(
            "CREATE TABLE t (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY HOUR TTL 1m",
          )
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "createTable") {
            expect(result.ast[0].ttl).toEqual({ value: 1, unit: "MONTHS" })
          }
        })

        it("parses ALTER TABLE SET TTL 3m as MONTHS", () => {
          const result = parseToAst("ALTER TABLE t SET TTL 3m")
          expect(result.errors).toHaveLength(0)
          if (result.ast[0].type === "alterTable") {
            const action = result.ast[0].action
            if (action.actionType === "setTtl") {
              expect(action.ttl).toEqual({ value: 3, unit: "MONTHS" })
            }
          }
        })
      })
    })
  })

  describe("DDL round-trip parsing", () => {
    const queries = [
      "DROP TABLE trades",
      "DROP TABLE IF EXISTS trades",
      "DROP ALL TABLES",
      "TRUNCATE TABLE trades",
      "TRUNCATE TABLE IF EXISTS trades",
      "RENAME TABLE old_trades TO new_trades",
      "SHOW TABLES",
      "SHOW COLUMNS FROM trades",
      "SHOW PARTITIONS FROM trades",
      "SHOW CREATE TABLE trades",
      "EXPLAIN SELECT * FROM trades",
    ]

    for (const query of queries) {
      it(`should round-trip: ${query}`, () => {
        const result1 = parseToAst(query)
        expect(result1.errors).toHaveLength(0)

        const sql = toSql(result1.ast[0])
        const result2 = parseToAst(sql)

        expect(result2.errors).toHaveLength(0)
        expect(result2.ast[0].type).toBe(result1.ast[0].type)
      })
    }
  })

  // ===========================================================================
  // Expression System (Chunk 1)
  // ===========================================================================

  describe("Expression operators", () => {
    // From QuestDB docs: /query/operators/text.md
    it("should parse || (string concatenation)", () => {
      const result = parseToAst("SELECT 'a' || 'b'")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        const col = select.columns[0]
        if (col.type === "selectItem") {
          expect(col.expression.type).toBe("binary")
          if (col.expression.type === "binary") {
            expect(col.expression.operator).toBe("||")
          }
        }
      }
    })

    it("should parse chained || concatenation", () => {
      const result = parseToAst("SELECT 'a' || 'b' || 'c'")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        const col = select.columns[0]
        if (col.type === "selectItem") {
          const expr = col.expression
          // Should be left-associative: (('a' || 'b') || 'c')
          expect(expr.type).toBe("binary")
          if (expr.type === "binary") {
            expect(expr.operator).toBe("||")
            expect(expr.left.type).toBe("binary")
          }
        }
      }
    })

    // From QuestDB docs: /query/operators/misc.md
    it("should parse :: (inline type cast)", () => {
      const result = parseToAst("SELECT 5::float")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        const col = select.columns[0]
        if (col.type === "selectItem") {
          expect(col.expression.type).toBe("typeCast")
          if (col.expression.type === "typeCast") {
            expect(col.expression.dataType).toBe("FLOAT")
          }
        }
      }
    })

    // From QuestDB docs: /query/sql/cast.md
    it("should parse :: shorthand cast with expressions", () => {
      const result = parseToAst("SELECT (3.5 + 2)::INT, 7234623::SHORT")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.columns).toHaveLength(2)
        const col0 = select.columns[0]
        const col1 = select.columns[1]
        if (col0.type === "selectItem")
          expect(col0.expression.type).toBe("typeCast")
        if (col1.type === "selectItem")
          expect(col1.expression.type).toBe("typeCast")
      }
    })

    // From QuestDB docs: /query/operators/text.md
    it("should parse ILIKE (case-insensitive pattern match)", () => {
      const result = parseToAst(
        "SELECT * FROM trades WHERE symbol ILIKE '%btc%'",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select" && select.where?.type === "binary") {
        expect(select.where.operator).toBe("ILIKE")
      }
    })

    // From QuestDB docs: /query/operators/text.md
    it("should parse LIKE and ILIKE side by side", () => {
      const result = parseToAst(
        "SELECT * FROM trades WHERE symbol LIKE '%BTC%' OR symbol ILIKE '%eth%'",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select" && select.where?.type === "binary") {
        expect(select.where.operator).toBe("OR")
      }
    })

    it("should parse NOT IN expression", () => {
      const result = parseToAst(
        "SELECT * FROM users WHERE NOT name IN ('Tim', 'Tom')",
      )
      expect(result.errors).toHaveLength(0)
    })

    // From QuestDB docs: /query/operators/numeric.md
    it("should parse arithmetic expressions: 5 + 2, 5 - 2, 5 / 2, 5 % 2", () => {
      for (const op of ["+", "-", "/", "%"]) {
        const result = parseToAst(`SELECT 5 ${op} 2`)
        expect(result.errors).toHaveLength(0)
        const select = result.ast[0]
        if (select.type === "select") {
          const col = select.columns[0]
          if (col.type === "selectItem") {
            expect(col.expression.type).toBe("binary")
            if (col.expression.type === "binary") {
              expect(col.expression.operator).toBe(op)
            }
          }
        }
      }
    })

    it("should parse unary minus", () => {
      const result = parseToAst("SELECT -5")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        const col = select.columns[0]
        if (col.type === "selectItem") {
          expect(col.expression.type).toBe("unary")
          if (col.expression.type === "unary") {
            expect(col.expression.operator).toBe("-")
          }
        }
      }
    })

    it("should parse 5-3 as binary minus (not 5 and -3)", () => {
      const result = parseToAst("SELECT 5-3")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        const col = select.columns[0]
        if (col.type === "selectItem") {
          expect(col.expression.type).toBe("binary")
          if (col.expression.type === "binary") {
            expect(col.expression.operator).toBe("-")
            expect(col.expression.left.type).toBe("literal")
            expect(col.expression.right.type).toBe("literal")
          }
        }
      }
    })

    // Operator precedence tests matching Java new registry
    it("should respect operator precedence: * binds tighter than +", () => {
      // 2 + 3 * 4 should parse as 2 + (3 * 4)
      const result = parseToAst("SELECT 2 + 3 * 4")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        const col = select.columns[0]
        if (col.type === "selectItem") {
          const expr = col.expression
          expect(expr.type).toBe("binary")
          if (expr.type === "binary") {
            expect(expr.operator).toBe("+")
            expect(expr.right.type).toBe("binary")
            if (expr.right.type === "binary") {
              expect(expr.right.operator).toBe("*")
            }
          }
        }
      }
    })

    it("should respect :: precedence (tighter than arithmetic)", () => {
      // col::int + 1 should parse as (col::int) + 1
      const result = parseToAst("SELECT col::int + 1 FROM trades")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        const col = select.columns[0]
        if (col.type === "selectItem") {
          const expr = col.expression
          expect(expr.type).toBe("binary")
          if (expr.type === "binary") {
            expect(expr.operator).toBe("+")
            expect(expr.left.type).toBe("typeCast")
          }
        }
      }
    })

    it("should respect || precedence (between set operators and arithmetic)", () => {
      // a || b = 'ab' should parse as (a || b) = 'ab'
      const result = parseToAst("SELECT * FROM t WHERE a || b = 'ab'")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select" && select.where?.type === "binary") {
        expect(select.where.operator).toBe("=")
        expect(select.where.left.type).toBe("binary")
        if (select.where.left.type === "binary") {
          expect(select.where.left.operator).toBe("||")
        }
      }
    })

    it("should separate equality (=) and relational (<) precedence levels", () => {
      // a < b = true should parse as (a < b) = true
      const result = parseToAst("SELECT * FROM t WHERE a < b = true")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select" && select.where?.type === "binary") {
        expect(select.where.operator).toBe("=")
        expect(select.where.left.type).toBe("binary")
        if (select.where.left.type === "binary") {
          expect(select.where.left.operator).toBe("<")
        }
      }
    })

    // From QuestDB docs: /query/sql/where.md
    it("should parse BETWEEN with timestamps", () => {
      const result = parseToAst(
        "SELECT * FROM scores WHERE ts BETWEEN '2018-01-01T00:00:23.000000Z' AND '2018-01-01T00:00:23.500000Z'",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.where?.type).toBe("between")
      }
    })

    // From QuestDB docs: /query/operators/comparison.md
    it("should parse IN with value list", () => {
      const result = parseToAst("SELECT 5 IN (1, 2, 7, 5, 8)")
      expect(result.errors).toHaveLength(0)
    })

    // From QuestDB docs: /query/sql/cast.md
    it("should parse CAST with multiple types", () => {
      const result = parseToAst(
        "SELECT CAST(3 + 2 AS INT), CAST(1578506142000000 AS TIMESTAMP), CAST('10.2' AS DOUBLE)",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.columns).toHaveLength(3)
        for (const col of select.columns) {
          if (col.type === "selectItem") {
            expect(col.expression.type).toBe("cast")
          }
        }
      }
    })

    // IS NULL / IS NOT NULL
    it("should parse IS NULL and IS NOT NULL", () => {
      const result = parseToAst("SELECT * FROM trades WHERE price IS NOT NULL")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.where?.type).toBe("isNull")
        if (select.where?.type === "isNull") {
          expect(select.where.not).toBe(true)
        }
      }
    })

    // AND/OR/NOT combinations
    it("should parse complex boolean expressions", () => {
      const result = parseToAst(
        "SELECT * FROM t WHERE a = 1 AND (b = 2 OR c = 3 AND NOT d)",
      )
      expect(result.errors).toHaveLength(0)
    })
  })

  describe("Expression round-trip tests", () => {
    const queries = [
      "SELECT 'a' || 'b'",
      "SELECT 5::FLOAT",
      "SELECT (3.5 + 2)::INT",
      "SELECT * FROM trades WHERE symbol ILIKE '%btc%'",
      "SELECT * FROM trades WHERE symbol LIKE '%BTC%'",
      "SELECT * FROM scores WHERE ts BETWEEN '2018-01-01' AND '2018-01-02'",
      "SELECT * FROM trades WHERE id IN (1, 2, 3)",
      "SELECT CAST(5 AS DOUBLE)",
      "SELECT * FROM trades WHERE price IS NOT NULL",
      "SELECT -5",
      "SELECT 2 + 3 * 4",
      "SELECT * FROM t WHERE a = 1 AND (b = 2 OR c = 3)",
    ]

    for (const query of queries) {
      it(`should round-trip: ${query}`, () => {
        const result1 = parseToAst(query)
        expect(result1.errors).toHaveLength(0)

        const sql = toSql(result1.ast[0])
        const result2 = parseToAst(sql)
        expect(result2.errors).toHaveLength(0)
        expect(result2.ast[0].type).toBe(result1.ast[0].type)
      })
    }
  })

  // ===========================================================================
  // SAMPLE BY (Chunk 2)
  // ===========================================================================

  describe("SAMPLE BY clause", () => {
    // --- FILL clause ---

    it("should parse SAMPLE BY with FILL(PREV)", () => {
      const result = parseToAst(
        "SELECT ts, max(price) FROM prices SAMPLE BY 1h FILL(PREV)",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.sampleBy?.duration).toBe("1h")
        expect(select.sampleBy?.fill).toEqual(["PREV"])
      }
    })

    it("should parse SAMPLE BY with FILL(LINEAR)", () => {
      const result = parseToAst(
        "SELECT ts, max(price) FROM prices SAMPLE BY 1h FILL(LINEAR)",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.sampleBy?.fill).toEqual(["LINEAR"])
      }
    })

    it("should parse SAMPLE BY with FILL(NULL)", () => {
      const result = parseToAst(
        "SELECT ts, max(price) FROM prices SAMPLE BY 1h FILL(NULL)",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.sampleBy?.fill).toEqual(["NULL"])
      }
    })

    it("should parse SAMPLE BY with FILL(NONE)", () => {
      const result = parseToAst(
        "SELECT ts, max(price) FROM prices SAMPLE BY 1h FILL(NONE)",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.sampleBy?.fill).toEqual(["NONE"])
      }
    })

    // From docs: multiple fill values per column
    it("should parse SAMPLE BY with multiple FILL values", () => {
      const result = parseToAst(
        "SELECT min(price), max(price), avg(price), ts FROM prices SAMPLE BY 1h FILL(NULL, 10, PREV)",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.sampleBy?.fill).toEqual(["NULL", "10", "PREV"])
      }
    })

    it("should parse SAMPLE BY with FILL(0) (numeric constant)", () => {
      const result = parseToAst(
        "SELECT timestamp, sum(wh) FROM meter SAMPLE BY 1h FILL(0)",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.sampleBy?.fill).toEqual(["0"])
      }
    })

    it("should parse SAMPLE BY with FILL(100.5) (decimal constant)", () => {
      const result = parseToAst(
        "SELECT ts, max(price) FROM prices SAMPLE BY 1h FILL(100.5)",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.sampleBy?.fill).toEqual(["100.5"])
      }
    })

    // --- ALIGN TO clause ---

    it("should parse SAMPLE BY with ALIGN TO CALENDAR", () => {
      const result = parseToAst(
        "SELECT ts, count() FROM trades SAMPLE BY 1d ALIGN TO CALENDAR",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.sampleBy?.alignTo?.mode).toBe("calendar")
      }
    })

    it("should parse SAMPLE BY with ALIGN TO FIRST OBSERVATION", () => {
      const result = parseToAst(
        "SELECT ts, count() FROM trades SAMPLE BY 1d ALIGN TO FIRST OBSERVATION",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.sampleBy?.alignTo?.mode).toBe("firstObservation")
      }
    })

    // From docs: ALIGN TO CALENDAR with TIME ZONE
    it("should parse ALIGN TO CALENDAR TIME ZONE", () => {
      const result = parseToAst(
        "SELECT ts, count() FROM trades SAMPLE BY 1d ALIGN TO CALENDAR TIME ZONE 'Europe/Berlin'",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.sampleBy?.alignTo?.mode).toBe("calendar")
        expect(select.sampleBy?.alignTo?.timeZone).toBe("Europe/Berlin")
      }
    })

    // From docs: ALIGN TO CALENDAR with OFFSET only
    it("should parse ALIGN TO CALENDAR WITH OFFSET", () => {
      const result = parseToAst(
        "SELECT ts, count() FROM trades SAMPLE BY 1d ALIGN TO CALENDAR WITH OFFSET '02:00'",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.sampleBy?.alignTo?.mode).toBe("calendar")
        expect(select.sampleBy?.alignTo?.offset).toBe("02:00")
      }
    })

    // From docs: ALIGN TO CALENDAR with TIME ZONE and OFFSET
    it("should parse ALIGN TO CALENDAR TIME ZONE with OFFSET", () => {
      const result = parseToAst(
        "SELECT ts, count() FROM trades SAMPLE BY 1d ALIGN TO CALENDAR TIME ZONE 'Europe/Berlin' WITH OFFSET '00:45'",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.sampleBy?.alignTo?.mode).toBe("calendar")
        expect(select.sampleBy?.alignTo?.timeZone).toBe("Europe/Berlin")
        expect(select.sampleBy?.alignTo?.offset).toBe("00:45")
      }
    })

    // --- FROM/TO clause ---

    // From docs: SAMPLE BY with FROM-TO range
    it("should parse SAMPLE BY with FROM/TO timestamps", () => {
      const result = parseToAst(
        "SELECT timestamp, count() FROM trades SAMPLE BY 1d FROM '2009-01-01' TO '2009-01-10' FILL(NULL)",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.sampleBy?.duration).toBe("1d")
        expect(select.sampleBy?.from).toBeDefined()
        expect(select.sampleBy?.to).toBeDefined()
        expect(select.sampleBy?.fill).toEqual(["NULL"])
      }
    })

    // --- Combined clauses ---

    // From docs: FILL + ALIGN TO combined
    it("should parse SAMPLE BY with FILL and ALIGN TO combined", () => {
      const result = parseToAst(
        "SELECT a, sum(a) FROM x SAMPLE BY 3h FILL(NONE) ALIGN TO CALENDAR",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.sampleBy?.duration).toBe("3h")
        expect(select.sampleBy?.fill).toEqual(["NONE"])
        expect(select.sampleBy?.alignTo?.mode).toBe("calendar")
      }
    })

    // Full combination: FILL + ALIGN TO with TIME ZONE
    it("should parse FILL + ALIGN TO CALENDAR TIME ZONE combined", () => {
      const result = parseToAst(
        "SELECT a, sum(a) FROM x SAMPLE BY 3h FILL(NONE) ALIGN TO CALENDAR TIME ZONE 'UTC'",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.sampleBy?.fill).toEqual(["NONE"])
        expect(select.sampleBy?.alignTo?.mode).toBe("calendar")
        expect(select.sampleBy?.alignTo?.timeZone).toBe("UTC")
      }
    })

    // Various time units
    it("should parse various SAMPLE BY time units", () => {
      for (const unit of ["1s", "5m", "1h", "1d", "1M", "1y"]) {
        const result = parseToAst(
          `SELECT avg(price) FROM trades SAMPLE BY ${unit}`,
        )
        expect(result.errors).toHaveLength(0)
        const select = result.ast[0]
        if (select.type === "select") {
          expect(select.sampleBy?.duration).toBe(unit)
        }
      }
    })

    // From docs: complex real-world examples
    it("should parse OHLC bar query with SAMPLE BY", () => {
      const result = parseToAst(
        "SELECT timestamp, symbol, first(price) AS open, max(price) AS high, min(price) AS low, last(price) AS close, sum(quantity) AS total_volume FROM fx_trades SAMPLE BY 1m",
      )
      expect(result.errors).toHaveLength(0)
    })

    it("should parse SAMPLE BY with multiple FILL values and ALIGN", () => {
      const result = parseToAst(
        "SELECT first(open), first(high), first(low), first(close) FROM sandwich SAMPLE BY 100T FILL(PREV, PREV, PREV, PREV)",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0]
      if (select.type === "select") {
        expect(select.sampleBy?.duration).toBe("100T")
        expect(select.sampleBy?.fill).toEqual(["PREV", "PREV", "PREV", "PREV"])
      }
    })
  })

  describe("JOIN round-trip tests", () => {
    const queries = [
      "SELECT * FROM trades t JOIN orders o ON t.id = o.trade_id",
      "SELECT * FROM trades t LEFT JOIN orders o ON t.id = o.trade_id",
      "SELECT * FROM trades t LEFT OUTER JOIN orders o ON t.id = o.trade_id",
      "SELECT * FROM trades t CROSS JOIN orders o",
      "SELECT * FROM trades t ASOF JOIN quotes q ON t.symbol = q.symbol",
      "SELECT * FROM trades t ASOF JOIN quotes q ON t.ts = q.ts TOLERANCE 1h",
      "SELECT * FROM trades t LT JOIN quotes q ON t.ts = q.ts TOLERANCE 30s",
      "SELECT * FROM buy SPLICE JOIN sell",
    ]

    for (const query of queries) {
      it(`should round-trip: ${query}`, () => {
        const result1 = parseToAst(query)
        expect(result1.errors).toHaveLength(0)

        const sql = toSql(result1.ast[0])
        const result2 = parseToAst(sql)
        expect(result2.errors).toHaveLength(0)
        expect(result2.ast[0].type).toBe("select")
      })
    }
  })

  describe("PIVOT statement", () => {
    it("should parse simple PIVOT with table source", () => {
      const result = parseToAst(
        "trades PIVOT (sum(amount) FOR category IN ('food', 'drinks'))",
      )
      expect(result.errors).toHaveLength(0)
      const pivot = result.ast[0]
      expect(pivot.type).toBe("pivot")
      if (pivot.type === "pivot") {
        expect((pivot.source as AST.QualifiedName).parts).toEqual(["trades"])
        expect(pivot.aggregations).toHaveLength(1)
        expect(pivot.aggregations[0].expression.type).toBe("function")
        expect(pivot.pivots).toHaveLength(1)
        expect(pivot.pivots[0].expression.type).toBe("column")
        expect(pivot.pivots[0].in.values).toHaveLength(2)
      }
    })

    it("should parse PIVOT with subquery source", () => {
      const result = parseToAst(
        "(SELECT * FROM trades) PIVOT (sum(amount) FOR category IN ('food', 'drinks'))",
      )
      expect(result.errors).toHaveLength(0)
      const pivot = result.ast[0]
      expect(pivot.type).toBe("pivot")
      if (pivot.type === "pivot") {
        expect((pivot.source as AST.SelectStatement).type).toBe("select")
      }
    })

    it("should parse PIVOT with alias", () => {
      const result = parseToAst(
        "trades PIVOT (sum(amount) FOR category IN ('food', 'drinks')) AS p",
      )
      expect(result.errors).toHaveLength(0)
      const pivot = result.ast[0]
      if (pivot.type === "pivot") {
        expect(pivot.alias).toBe("p")
      }
    })

    it("should parse PIVOT with multiple aggregations", () => {
      const result = parseToAst(
        "trades PIVOT (sum(amount) AS total, avg(price) AS avg_price FOR category IN ('food', 'drinks'))",
      )
      expect(result.errors).toHaveLength(0)
      const pivot = result.ast[0]
      if (pivot.type === "pivot") {
        expect(pivot.aggregations).toHaveLength(2)
        expect(pivot.aggregations[0].alias).toBe("total")
        expect(pivot.aggregations[1].alias).toBe("avg_price")
      }
    })

    it("should parse PIVOT with GROUP BY", () => {
      const result = parseToAst(
        "trades PIVOT (sum(amount) FOR category IN ('food', 'drinks') GROUP BY region)",
      )
      expect(result.errors).toHaveLength(0)
      const pivot = result.ast[0]
      if (pivot.type === "pivot") {
        expect(pivot.groupBy).toHaveLength(1)
      }
    })

    it("should parse PIVOT with ORDER BY and LIMIT", () => {
      const result = parseToAst(
        "trades PIVOT (sum(amount) FOR category IN ('food', 'drinks')) ORDER BY food DESC LIMIT 10",
      )
      expect(result.errors).toHaveLength(0)
      const pivot = result.ast[0]
      if (pivot.type === "pivot") {
        expect(pivot.orderBy).toHaveLength(1)
        expect(pivot.limit).toBeDefined()
      }
    })

    it("should parse PIVOT with WHERE clause", () => {
      const result = parseToAst(
        "trades WHERE price > 100 PIVOT (sum(amount) FOR category IN ('food', 'drinks'))",
      )
      expect(result.errors).toHaveLength(0)
      const pivot = result.ast[0]
      if (pivot.type === "pivot") {
        expect(pivot.where).toBeDefined()
      }
    })

    it("should parse PIVOT with subquery IN source", () => {
      const result = parseToAst(
        "trades PIVOT (sum(amount) FOR category IN (SELECT DISTINCT category FROM categories))",
      )
      expect(result.errors).toHaveLength(0)
      const pivot = result.ast[0]
      if (pivot.type === "pivot") {
        expect(pivot.pivots[0].in.select).toBeDefined()
      }
    })

    it("should parse PIVOT with multiple FOR clauses without FOR keyword", () => {
      const result = parseToAst(
        "trades PIVOT (avg(price) FOR symbol IN ('BTC-USD', 'ETH-USD') side IN ('buy', 'sell'))",
      )
      expect(result.errors).toHaveLength(0)
      const pivot = result.ast[0]
      if (pivot.type === "pivot") {
        expect(pivot.pivots).toHaveLength(2)
        expect(pivot.pivots[1].in.values).toHaveLength(2)
      }
    })

    it("should parse PIVOT with multiple FOR clauses with FOR keyword", () => {
      const result = parseToAst(
        "trades PIVOT (avg(price) FOR symbol IN ('BTC-USD', 'ETH-USD') FOR side IN ('buy', 'sell'))",
      )
      expect(result.errors).toHaveLength(0)
      const pivot = result.ast[0]
      if (pivot.type === "pivot") {
        expect(pivot.pivots).toHaveLength(2)
      }
    })

    it("should parse PIVOT with multiple FOR clauses and subquery IN", () => {
      const result = parseToAst(
        "trades PIVOT (avg(price) FOR symbol IN (SELECT DISTINCT symbol FROM trades) side IN ('buy', 'sell'))",
      )
      expect(result.errors).toHaveLength(0)
      const pivot = result.ast[0]
      if (pivot.type === "pivot") {
        expect(pivot.pivots).toHaveLength(2)
        expect(pivot.pivots[0].in.select).toBeDefined()
        expect(pivot.pivots[1].in.values).toHaveLength(2)
      }
    })

    it("should parse PIVOT with SELECT source", () => {
      const result = parseToAst(
        "SELECT * FROM trades PIVOT (avg(price) FOR symbol IN ('BTC-USD', 'ETH-USD'))",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      // SELECT ... PIVOT is parsed as a select statement with a pivot clause
      expect(stmt.type).toBe("select")
      if (stmt.type === "select") {
        expect(stmt.pivot).toBeDefined()
      }
    })

    it("should parse PIVOT with expression aggregate", () => {
      const result = parseToAst(
        "trades PIVOT (sum(price * amount) / 2 AS half_value FOR symbol IN ('BTC-USD', 'ETH-USD'))",
      )
      expect(result.errors).toHaveLength(0)
      const pivot = result.ast[0]
      if (pivot.type === "pivot") {
        expect(pivot.aggregations).toHaveLength(1)
        expect(pivot.aggregations[0].alias).toBe("half_value")
      }
    })

    it("should parse PIVOT with multiple aggregates and expression aggregate", () => {
      const result = parseToAst(
        "trades PIVOT (avg(price) AS avg_price, sum(price * amount) / 2 AS half_value FOR symbol IN ('BTC-USD', 'ETH-USD'))",
      )
      expect(result.errors).toHaveLength(0)
      const pivot = result.ast[0]
      if (pivot.type === "pivot") {
        expect(pivot.aggregations).toHaveLength(2)
        expect(pivot.aggregations[0].alias).toBe("avg_price")
        expect(pivot.aggregations[1].alias).toBe("half_value")
      }
    })

    it("should parse PIVOT with CTE", () => {
      const result = parseToAst(
        "WITH recent_trades AS (SELECT * FROM trades WHERE timestamp > dateadd('d', -1, now())) " +
          "SELECT * FROM recent_trades PIVOT (avg(price) FOR symbol IN (SELECT DISTINCT symbol FROM recent_trades) GROUP BY side)",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast).toHaveLength(1)
    })

    it("should parse PIVOT with dynamic subquery IN and GROUP BY", () => {
      const result = parseToAst(
        "trades PIVOT (avg(price) FOR symbol IN (SELECT DISTINCT symbol FROM trades ORDER BY symbol) GROUP BY side)",
      )
      expect(result.errors).toHaveLength(0)
      const pivot = result.ast[0]
      if (pivot.type === "pivot") {
        expect(pivot.pivots[0].in.select).toBeDefined()
        expect(pivot.groupBy).toHaveLength(1)
      }
    })

    it("should parse PIVOT FOR...IN with AS aliases on values", () => {
      const result = parseToAst(
        "trades PIVOT (avg(price) FOR symbol IN ('BTC-USD' AS bitcoin, 'ETH-USD' AS ethereum))",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast).toHaveLength(1)
      const pivot = result.ast[0]
      expect(pivot.type).toBe("pivot")
      if (pivot.type === "pivot") {
        expect(pivot.pivots).toHaveLength(1)
        const values = pivot.pivots[0].in.values!
        expect(values).toHaveLength(2)
        expect(values[0].alias).toBe("bitcoin")
        expect(values[1].alias).toBe("ethereum")
      }
    })

    it("should parse PIVOT FOR...IN with mixed aliased and unaliased values", () => {
      const result = parseToAst(
        "trades PIVOT (avg(price) FOR symbol IN ('BTC-USD' AS bitcoin, 'ETH-USD'))",
      )
      expect(result.errors).toHaveLength(0)
      const pivot = result.ast[0]
      if (pivot.type === "pivot") {
        const values = pivot.pivots[0].in.values!
        expect(values).toHaveLength(2)
        expect(values[0].alias).toBe("bitcoin")
        expect(values[1].alias).toBeUndefined()
      }
    })
  })

  describe("PIVOT multi-statement boundary", () => {
    it("should parse two consecutive pivot statements as separate statements", () => {
      const sql = `trades PIVOT (avg(price) FOR symbol IN ('ETH-USDT'))
trades PIVOT (sum(amount) FOR symbol IN ('BTC-USDT'))`
      const result = parseToAst(sql)
      expect(result.ast).toHaveLength(2)
      expect(result.ast[0].type).toBe("pivot")
      expect(result.ast[1].type).toBe("pivot")
    })

    it("should not consume next table name as alias without AS", () => {
      const sql = `trades PIVOT (avg(price) FOR symbol IN ('ETH-USDT'))
orders PIVOT (sum(amount) FOR status IN ('open'))`
      const result = parseToAst(sql)
      expect(result.ast).toHaveLength(2)
      if (result.ast[0].type === "pivot") {
        expect(result.ast[0].alias).toBeUndefined()
      }
    })

    it("should still support PIVOT alias with AS keyword", () => {
      const result = parseToAst(
        "trades PIVOT (avg(price) FOR symbol IN ('ETH-USDT')) AS p",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast).toHaveLength(1)
      if (result.ast[0].type === "pivot") {
        expect(result.ast[0].alias).toBe("p")
      }
    })
  })

  describe("PIVOT round-trip tests", () => {
    const queries = [
      "trades PIVOT (sum(amount) FOR category IN ('food', 'drinks'))",
      "trades PIVOT (sum(amount) AS total, avg(price) AS avg_price FOR category IN ('food', 'drinks'))",
      "trades PIVOT (sum(amount) FOR category IN ('food', 'drinks') GROUP BY region)",
      "trades PIVOT (sum(amount) FOR category IN ('food', 'drinks')) ORDER BY food DESC LIMIT 10",
      "(SELECT * FROM trades) PIVOT (sum(amount) FOR category IN ('food', 'drinks'))",
      "trades WHERE price > 100 PIVOT (sum(amount) FOR category IN ('food', 'drinks'))",
      "trades PIVOT (sum(amount) FOR category IN ('food', 'drinks')) AS p",
      "trades PIVOT (avg(price) FOR symbol IN ('BTC-USD' AS bitcoin, 'ETH-USD' AS ethereum))",
      "trades PIVOT (avg(price) FOR symbol IN ('BTC-USD' AS bitcoin, 'ETH-USD'))",
    ]

    for (const query of queries) {
      it(`should round-trip: ${query}`, () => {
        const result1 = parseToAst(query)
        expect(result1.errors).toHaveLength(0)

        const sql = toSql(result1.ast[0])
        const result2 = parseToAst(sql)
        expect(result2.errors).toHaveLength(0)
        expect(result2.ast[0].type).toBe("pivot")
      })
    }
  })

  describe("VIEW statements", () => {
    it("should parse CREATE VIEW", () => {
      const result = parseToAst("CREATE VIEW my_view AS (SELECT * FROM trades)")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      expect(stmt.type).toBe("createView")
      if (stmt.type === "createView") {
        expect(stmt.view.parts).toEqual(["my_view"])
        expect(stmt.query.type).toBe("select")
        expect(stmt.orReplace).toBeUndefined()
        expect(stmt.ifNotExists).toBeUndefined()
      }
    })

    it("should parse CREATE VIEW without parentheses", () => {
      const result = parseToAst("CREATE VIEW my_view AS SELECT * FROM trades")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("createView")
    })

    it("should parse CREATE OR REPLACE VIEW", () => {
      const result = parseToAst(
        "CREATE OR REPLACE VIEW my_view AS (SELECT * FROM trades)",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "createView") {
        expect(stmt.orReplace).toBe(true)
      }
    })

    it("should parse CREATE VIEW IF NOT EXISTS", () => {
      const result = parseToAst(
        "CREATE VIEW IF NOT EXISTS my_view AS (SELECT * FROM trades)",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "createView") {
        expect(stmt.ifNotExists).toBe(true)
      }
    })

    it("should parse CREATE VIEW with CTE query", () => {
      const result = parseToAst(
        "CREATE VIEW my_view AS (WITH cte AS (SELECT * FROM trades) SELECT * FROM cte)",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("createView")
    })

    it("should parse ALTER VIEW", () => {
      const result = parseToAst(
        "ALTER VIEW my_view AS (SELECT symbol, price FROM trades)",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      expect(stmt.type).toBe("alterView")
      if (stmt.type === "alterView") {
        expect(stmt.view.parts).toEqual(["my_view"])
        expect(stmt.query.type).toBe("select")
      }
    })

    it("should parse ALTER VIEW without parentheses", () => {
      const result = parseToAst(
        "ALTER VIEW my_view AS SELECT symbol FROM trades",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("alterView")
    })

    it("should parse DROP VIEW", () => {
      const result = parseToAst("DROP VIEW my_view")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      expect(stmt.type).toBe("dropView")
      if (stmt.type === "dropView") {
        expect(stmt.view.parts).toEqual(["my_view"])
        expect(stmt.ifExists).toBe(false)
      }
    })

    it("should parse DROP VIEW IF EXISTS", () => {
      const result = parseToAst("DROP VIEW IF EXISTS my_view")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "dropView") {
        expect(stmt.ifExists).toBe(true)
      }
    })
  })

  describe("VIEW round-trip tests", () => {
    const queries = [
      "CREATE VIEW my_view AS (SELECT * FROM trades)",
      "CREATE OR REPLACE VIEW my_view AS (SELECT * FROM trades)",
      "CREATE VIEW IF NOT EXISTS my_view AS (SELECT symbol, price FROM trades WHERE price > 100)",
      "ALTER VIEW my_view AS (SELECT symbol, price FROM trades)",
      "DROP VIEW my_view",
      "DROP VIEW IF EXISTS my_view",
    ]

    for (const query of queries) {
      it(`should round-trip: ${query}`, () => {
        const result1 = parseToAst(query)
        expect(result1.errors).toHaveLength(0)

        const sql = toSql(result1.ast[0])
        const result2 = parseToAst(sql)
        expect(result2.errors).toHaveLength(0)
        expect(result2.ast[0].type).toBe(result1.ast[0].type)
      })
    }
  })

  describe("SHOW statements", () => {
    it("should parse SHOW TABLES", () => {
      const result = parseToAst("SHOW TABLES")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "show") {
        expect(stmt.showType).toBe("tables")
      }
    })

    it("should parse SHOW COLUMNS FROM table", () => {
      const result = parseToAst("SHOW COLUMNS FROM trades")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "show") {
        expect(stmt.showType).toBe("columns")
        expect(stmt.table?.parts).toEqual(["trades"])
      }
    })

    it("should parse SHOW PARTITIONS FROM table", () => {
      const result = parseToAst("SHOW PARTITIONS FROM trades")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "show") {
        expect(stmt.showType).toBe("partitions")
      }
    })

    it("should parse SHOW CREATE TABLE", () => {
      const result = parseToAst("SHOW CREATE TABLE trades")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "show") {
        expect(stmt.showType).toBe("createTable")
        expect(stmt.table?.parts).toEqual(["trades"])
      }
    })

    it("should parse SHOW CREATE VIEW", () => {
      const result = parseToAst("SHOW CREATE VIEW my_view")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "show") {
        expect(stmt.showType).toBe("createView")
        expect(stmt.table?.parts).toEqual(["my_view"])
      }
    })

    it("should parse SHOW CREATE MATERIALIZED VIEW", () => {
      const result = parseToAst("SHOW CREATE MATERIALIZED VIEW my_mat_view")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "show") {
        expect(stmt.showType).toBe("createMaterializedView")
        expect(stmt.table?.parts).toEqual(["my_mat_view"])
      }
    })

    it("should parse SHOW PARAMETERS", () => {
      const result = parseToAst("SHOW PARAMETERS")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "show") {
        expect(stmt.showType).toBe("parameters")
      }
    })

    it("should parse SHOW TRANSACTION ISOLATION LEVEL", () => {
      const result = parseToAst("SHOW TRANSACTION ISOLATION LEVEL")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "show") {
        expect(stmt.showType).toBe("transactionIsolationLevel")
      }
    })

    it("should parse SHOW transaction_isolation", () => {
      const result = parseToAst("SHOW transaction_isolation")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "show") {
        expect(stmt.showType).toBe("transactionIsolationLevel")
      }
    })

    it("should parse SHOW max_identifier_length", () => {
      const result = parseToAst("SHOW max_identifier_length")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "show") {
        expect(stmt.showType).toBe("maxIdentifierLength")
      }
    })

    it("should parse SHOW standard_conforming_strings", () => {
      const result = parseToAst("SHOW standard_conforming_strings")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "show") {
        expect(stmt.showType).toBe("standardConformingStrings")
      }
    })

    it("should parse SHOW search_path", () => {
      const result = parseToAst("SHOW search_path")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "show") {
        expect(stmt.showType).toBe("searchPath")
      }
    })

    it("should parse SHOW datestyle", () => {
      const result = parseToAst("SHOW datestyle")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "show") {
        expect(stmt.showType).toBe("dateStyle")
      }
    })

    it("should parse SHOW TIME ZONE", () => {
      const result = parseToAst("SHOW TIME ZONE")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "show") {
        expect(stmt.showType).toBe("timeZone")
      }
    })

    it("should parse SHOW server_version_num", () => {
      const result = parseToAst("SHOW server_version_num")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "show") {
        expect(stmt.showType).toBe("serverVersionNum")
      }
    })

    it("should parse SHOW default_transaction_read_only", () => {
      const result = parseToAst("SHOW default_transaction_read_only")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "show") {
        expect(stmt.showType).toBe("defaultTransactionReadOnly")
      }
    })
  })

  describe("SHOW round-trip tests", () => {
    const queries = [
      "SHOW TABLES",
      "SHOW COLUMNS FROM trades",
      "SHOW PARTITIONS FROM trades",
      "SHOW CREATE TABLE trades",
      "SHOW CREATE VIEW my_view",
      "SHOW CREATE MATERIALIZED VIEW my_mat_view",
      "SHOW PARAMETERS",
      "SHOW TRANSACTION ISOLATION LEVEL",
      "SHOW max_identifier_length",
      "SHOW standard_conforming_strings",
      "SHOW search_path",
      "SHOW datestyle",
      "SHOW TIME ZONE",
      "SHOW server_version_num",
      "SHOW default_transaction_read_only",
    ]

    for (const query of queries) {
      it(`should round-trip: ${query}`, () => {
        const result1 = parseToAst(query)
        expect(result1.errors).toHaveLength(0)

        const sql = toSql(result1.ast[0])
        const result2 = parseToAst(sql)
        expect(result2.errors).toHaveLength(0)
        expect(result2.ast[0].type).toBe("show")
      })
    }
  })

  describe("SAMPLE BY round-trip tests", () => {
    const queries = [
      "SELECT avg(price) FROM trades SAMPLE BY 1h",
      "SELECT ts, max(price) FROM prices SAMPLE BY 1h FILL(PREV)",
      "SELECT ts, max(price) FROM prices SAMPLE BY 1h FILL(NULL)",
      "SELECT ts, max(price) FROM prices SAMPLE BY 1h FILL(LINEAR)",
      "SELECT ts, max(price) FROM prices SAMPLE BY 1h FILL(NONE)",
      "SELECT ts, max(price) FROM prices SAMPLE BY 1h FILL(100.5)",
      "SELECT min(price), max(price), avg(price), ts FROM prices SAMPLE BY 1h FILL(NULL, 10, PREV)",
      "SELECT ts, count() FROM trades SAMPLE BY 1d ALIGN TO CALENDAR",
      "SELECT ts, count() FROM trades SAMPLE BY 1d ALIGN TO FIRST OBSERVATION",
      "SELECT ts, count() FROM trades SAMPLE BY 1d ALIGN TO CALENDAR TIME ZONE 'Europe/Berlin'",
      "SELECT ts, count() FROM trades SAMPLE BY 1d ALIGN TO CALENDAR WITH OFFSET '02:00'",
      "SELECT ts, count() FROM trades SAMPLE BY 1d ALIGN TO CALENDAR TIME ZONE 'Europe/Berlin' WITH OFFSET '00:45'",
      "SELECT a, sum(a) FROM x SAMPLE BY 3h FILL(NONE) ALIGN TO CALENDAR",
    ]

    for (const query of queries) {
      it(`should round-trip: ${query}`, () => {
        const result1 = parseToAst(query)
        expect(result1.errors).toHaveLength(0)

        const sql = toSql(result1.ast[0])
        const result2 = parseToAst(sql)
        expect(result2.errors).toHaveLength(0)
        expect(result2.ast[0].type).toBe("select")
      })
    }
  })

  // ===========================================================================
  // Bitwise & IP Operators
  // ===========================================================================

  describe("Bitwise Operators", () => {
    it("should parse bitwise AND (&)", () => {
      const result = parseToAst("SELECT a & b FROM t")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0] as AST.SelectStatement
      const expr = (select.columns[0] as AST.ExpressionSelectItem)
        .expression as AST.BinaryExpression
      expect(expr.type).toBe("binary")
      expect(expr.operator).toBe("&")
    })

    it("should parse bitwise OR (|)", () => {
      const result = parseToAst("SELECT a | b FROM t")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0] as AST.SelectStatement
      const expr = (select.columns[0] as AST.ExpressionSelectItem)
        .expression as AST.BinaryExpression
      expect(expr.type).toBe("binary")
      expect(expr.operator).toBe("|")
    })

    it("should parse bitwise XOR (^)", () => {
      const result = parseToAst("SELECT a ^ b FROM t")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0] as AST.SelectStatement
      const expr = (select.columns[0] as AST.ExpressionSelectItem)
        .expression as AST.BinaryExpression
      expect(expr.type).toBe("binary")
      expect(expr.operator).toBe("^")
    })

    it("should parse unary bitwise complement (~)", () => {
      const result = parseToAst("SELECT ~a FROM t")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0] as AST.SelectStatement
      const expr = (select.columns[0] as AST.ExpressionSelectItem)
        .expression as AST.UnaryExpression
      expect(expr.type).toBe("unary")
      expect(expr.operator).toBe("~")
    })

    it("should parse chained bitwise operators", () => {
      const result = parseToAst("SELECT a & b | c ^ d FROM t")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0] as AST.SelectStatement
      const expr = (select.columns[0] as AST.ExpressionSelectItem)
        .expression as AST.BinaryExpression
      // | is lowest precedence among bitwise: (a & b) | (c ^ d)
      expect(expr.type).toBe("binary")
      expect(expr.operator).toBe("|")
    })

    it("should parse bitwise AND with correct precedence vs OR", () => {
      // a | b & c should parse as a | (b & c) since & has higher precedence
      const result = parseToAst("SELECT a | b & c FROM t")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0] as AST.SelectStatement
      const expr = (select.columns[0] as AST.ExpressionSelectItem)
        .expression as AST.BinaryExpression
      expect(expr.type).toBe("binary")
      expect(expr.operator).toBe("|")
      expect(expr.right.type).toBe("binary")
      expect((expr.right as AST.BinaryExpression).operator).toBe("&")
    })

    it("should parse bitwise XOR with correct precedence between AND and OR", () => {
      // a | b ^ c & d should parse as a | ((b ^ (c & d)))
      const result = parseToAst("SELECT a | b ^ c & d FROM t")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0] as AST.SelectStatement
      const expr = (select.columns[0] as AST.ExpressionSelectItem)
        .expression as AST.BinaryExpression
      expect(expr.type).toBe("binary")
      expect(expr.operator).toBe("|")
      // right side: b ^ (c & d)
      const right = expr.right as AST.BinaryExpression
      expect(right.operator).toBe("^")
      expect((right.right as AST.BinaryExpression).operator).toBe("&")
    })

    it("should disambiguate | from ||", () => {
      const result = parseToAst("SELECT a || b FROM t")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0] as AST.SelectStatement
      const expr = (select.columns[0] as AST.ExpressionSelectItem)
        .expression as AST.BinaryExpression
      expect(expr.type).toBe("binary")
      expect(expr.operator).toBe("||")
    })

    it("should parse bitwise operators in WHERE clause", () => {
      const result = parseToAst("SELECT * FROM t WHERE flags & 1 = 1")
      expect(result.errors).toHaveLength(0)
    })
  })

  describe("WITHIN operator", () => {
    it("should parse WITHIN with multiple arguments", () => {
      const result = parseToAst(
        "SELECT * FROM t WHERE geo WITHIN (1.0, 2.0, 3.0)",
      )
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0] as AST.SelectStatement
      const where = select.where as AST.WithinExpression
      expect(where.type).toBe("within")
      expect(where.values).toHaveLength(3)
    })

    it("should parse WITHIN with column reference", () => {
      const result = parseToAst("SELECT * FROM t WHERE ip WITHIN (hash)")
      expect(result.errors).toHaveLength(0)
      const select = result.ast[0] as AST.SelectStatement
      const where = select.where as AST.WithinExpression
      expect(where.type).toBe("within")
      expect(where.values).toHaveLength(1)
    })
  })

  describe("Bitwise & WITHIN round-trip", () => {
    const queries = [
      "SELECT a & b FROM t",
      "SELECT a | b FROM t",
      "SELECT a ^ b FROM t",
      "SELECT ~a FROM t",
      "SELECT a & b | c FROM t",
      "SELECT a || b FROM t",
      "SELECT * FROM t WHERE flags & 1 = 1",
      "SELECT * FROM t WHERE geo WITHIN (1.0, 2.0, 3.0)",
    ]

    for (const query of queries) {
      it(`should round-trip: ${query}`, () => {
        const result1 = parseToAst(query)
        expect(result1.errors).toHaveLength(0)

        const sql = toSql(result1.ast[0])
        const result2 = parseToAst(sql)
        expect(result2.errors).toHaveLength(0)
      })
    }
  })

  // ===========================================================================
  // Materialized View
  // ===========================================================================

  describe("CREATE MATERIALIZED VIEW", () => {
    it("should parse basic CREATE MATERIALIZED VIEW", () => {
      const result = parseToAst(
        "CREATE MATERIALIZED VIEW mv AS (SELECT avg(price) FROM trades SAMPLE BY 1h) PARTITION BY DAY",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CreateMaterializedViewStatement
      expect(stmt.type).toBe("createMaterializedView")
      expect(stmt.view.parts).toEqual(["mv"])
      expect(stmt.query.type).toBe("select")
      expect(stmt.partitionBy).toBe("DAY")
    })

    it("should parse CREATE MATERIALIZED VIEW IF NOT EXISTS", () => {
      const result = parseToAst(
        "CREATE MATERIALIZED VIEW IF NOT EXISTS mv AS (SELECT * FROM t SAMPLE BY 1d) PARTITION BY MONTH",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CreateMaterializedViewStatement
      expect(stmt.ifNotExists).toBe(true)
    })

    it("should parse CREATE MATERIALIZED VIEW WITH BASE", () => {
      const result = parseToAst(
        "CREATE MATERIALIZED VIEW mv WITH BASE trades AS (SELECT avg(price) FROM trades SAMPLE BY 1h) PARTITION BY DAY",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CreateMaterializedViewStatement
      expect(stmt.baseTable?.parts).toEqual(["trades"])
    })

    it("should parse REFRESH IMMEDIATE", () => {
      const result = parseToAst(
        "CREATE MATERIALIZED VIEW mv REFRESH IMMEDIATE AS (SELECT * FROM t SAMPLE BY 1h) PARTITION BY HOUR",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CreateMaterializedViewStatement
      expect(stmt.refresh?.mode).toBe("immediate")
    })

    it("should parse REFRESH MANUAL DEFERRED", () => {
      const result = parseToAst(
        "CREATE MATERIALIZED VIEW mv REFRESH MANUAL DEFERRED AS (SELECT * FROM t SAMPLE BY 1d) PARTITION BY DAY",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CreateMaterializedViewStatement
      expect(stmt.refresh?.mode).toBe("manual")
      expect(stmt.refresh?.deferred).toBe(true)
    })

    it("should parse REFRESH EVERY with START and TIME ZONE", () => {
      const result = parseToAst(
        "CREATE MATERIALIZED VIEW mv REFRESH EVERY 1h START '2024-01-01' TIME ZONE 'UTC' AS (SELECT * FROM t SAMPLE BY 1h) PARTITION BY DAY",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CreateMaterializedViewStatement
      expect(stmt.refresh?.every).toBeDefined()
      expect(stmt.refresh?.start).toBe("2024-01-01")
      expect(stmt.refresh?.timeZone).toBe("UTC")
    })

    it("should parse PERIOD with LENGTH", () => {
      const result = parseToAst(
        "CREATE MATERIALIZED VIEW mv PERIOD (LENGTH 1h) AS (SELECT * FROM t SAMPLE BY 1h) PARTITION BY DAY",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CreateMaterializedViewStatement
      expect(stmt.period?.length).toBeDefined()
    })

    it("should parse PERIOD with LENGTH as identifier", () => {
      const result = parseToAst(
        "CREATE MATERIALIZED VIEW mv PERIOD(LENGTH myvar) AS SELECT * FROM t",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CreateMaterializedViewStatement
      expect(stmt.period?.length).toBe("myvar")
    })

    it("should parse PERIOD with SAMPLE BY INTERVAL", () => {
      const result = parseToAst(
        "CREATE MATERIALIZED VIEW mv PERIOD (SAMPLE BY INTERVAL) AS (SELECT * FROM t SAMPLE BY 1h) PARTITION BY DAY",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CreateMaterializedViewStatement
      expect(stmt.period?.sampleByInterval).toBe(true)
    })

    it("should parse PERIOD with LENGTH, TIME ZONE and DELAY", () => {
      const result = parseToAst(
        "CREATE MATERIALIZED VIEW mv PERIOD (LENGTH 1h TIME ZONE 'UTC' DELAY 5m) AS (SELECT * FROM t SAMPLE BY 1h) PARTITION BY HOUR",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CreateMaterializedViewStatement
      expect(stmt.period?.length).toBeDefined()
      expect(stmt.period?.timeZone).toBe("UTC")
      expect(stmt.period?.delay).toBeDefined()
    })

    it("should parse TIMESTAMP clause", () => {
      const result = parseToAst(
        "CREATE MATERIALIZED VIEW mv AS (SELECT * FROM t SAMPLE BY 1h) TIMESTAMP(ts) PARTITION BY DAY",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CreateMaterializedViewStatement
      expect(stmt.timestamp).toBeDefined()
    })

    it("should parse TTL clause", () => {
      const result = parseToAst(
        "CREATE MATERIALIZED VIEW mv AS (SELECT * FROM t SAMPLE BY 1d) PARTITION BY DAY TTL 30 DAYS",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CreateMaterializedViewStatement
      expect(stmt.ttl).toEqual({ value: 30, unit: "DAYS" })
    })

    it("should parse IN VOLUME clause", () => {
      const result = parseToAst(
        "CREATE MATERIALIZED VIEW mv AS (SELECT * FROM t SAMPLE BY 1d) PARTITION BY DAY IN VOLUME myvolume",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CreateMaterializedViewStatement
      expect(stmt.volume).toBe("myvolume")
    })

    it("should parse PERIOD LENGTH with identifier value", () => {
      const withString = parseToAst(
        "CREATE MATERIALIZED VIEW mv PERIOD(LENGTH '1d') AS SELECT * FROM t",
      )
      expect(withString.errors).toHaveLength(0)
      const mvString = withString.ast[0] as AST.CreateMaterializedViewStatement
      expect(mvString.period?.length).toBe("1d")

      const withNumber = parseToAst(
        "CREATE MATERIALIZED VIEW mv PERIOD(LENGTH 100) AS SELECT * FROM t",
      )
      expect(withNumber.errors).toHaveLength(0)
      const mvNumber = withNumber.ast[0] as AST.CreateMaterializedViewStatement
      expect(mvNumber.period?.length).toBe("100")

      const withIdent = parseToAst(
        "CREATE MATERIALIZED VIEW mv PERIOD(LENGTH myvar) AS SELECT * FROM t",
      )
      expect(withIdent.errors).toHaveLength(0)
      const mvIdent = withIdent.ast[0] as AST.CreateMaterializedViewStatement
      expect(mvIdent.period?.length).toBe("myvar")
    })

    it("TTL duration with invalid unit produces error", () => {
      for (const dur of ["10s", "500T"]) {
        const result = parseToAst(
          `CREATE TABLE t (x INT) TIMESTAMP(x) PARTITION BY HOUR TTL ${dur}`,
        )
        expect(result.errors.length).toBeGreaterThan(0)
        expect(result.errors[0].message).toContain("Invalid TTL duration unit")
      }
    })

    it("TTL duration with valid units parses correctly", () => {
      for (const [dur, unit] of [
        ["12h", "HOURS"],
        ["30d", "DAYS"],
        ["2w", "WEEKS"],
        ["6M", "MONTHS"],
        ["1y", "YEARS"],
      ]) {
        const result = parseToAst(
          `CREATE TABLE t_${dur} (x INT) TIMESTAMP(x) PARTITION BY HOUR TTL ${dur}`,
        )
        expect(result.errors).toHaveLength(0)
        const stmt = result.ast[0] as AST.CreateTableStatement
        expect(stmt.ttl!.unit).toBe(unit)
      }
    })

    it("ALTER TABLE SET TTL with invalid unit produces error", () => {
      const result = parseToAst("ALTER TABLE t SET TTL 5s")
      expect(result.errors.length).toBeGreaterThan(0)
      expect(result.errors[0].message).toContain("Invalid TTL duration unit")
    })
  })

  describe("ALTER MATERIALIZED VIEW", () => {
    it("should parse ALTER COLUMN ADD INDEX", () => {
      const result = parseToAst(
        "ALTER MATERIALIZED VIEW mv ALTER COLUMN sym ADD INDEX",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.AlterMaterializedViewStatement
      expect(stmt.type).toBe("alterMaterializedView")
      expect(stmt.action.actionType).toBe("addIndex")
      expect((stmt.action as AST.AlterMaterializedViewAddIndex).column).toBe(
        "sym",
      )
    })

    it("should parse ALTER COLUMN ADD INDEX CAPACITY", () => {
      const result = parseToAst(
        "ALTER MATERIALIZED VIEW mv ALTER COLUMN sym ADD INDEX CAPACITY 256",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.AlterMaterializedViewStatement
      expect((stmt.action as AST.AlterMaterializedViewAddIndex).capacity).toBe(
        256,
      )
    })

    it("should parse ALTER COLUMN SYMBOL CAPACITY", () => {
      const result = parseToAst(
        "ALTER MATERIALIZED VIEW mv ALTER COLUMN sym SYMBOL CAPACITY 512",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.AlterMaterializedViewStatement
      expect(stmt.action.actionType).toBe("symbolCapacity")
      expect(
        (stmt.action as AST.AlterMaterializedViewSymbolCapacity).capacity,
      ).toBe(512)
    })

    it("should parse SET TTL", () => {
      const result = parseToAst("ALTER MATERIALIZED VIEW mv SET TTL 30 DAYS")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.AlterMaterializedViewStatement
      expect(stmt.action.actionType).toBe("setTtl")
      expect((stmt.action as AST.AlterMaterializedViewSetTtl).ttl).toEqual({
        value: 30,
        unit: "DAYS",
      })
    })

    it("SET TTL with invalid duration unit produces error", () => {
      const result = parseToAst("ALTER MATERIALIZED VIEW mv SET TTL 60s")
      expect(result.errors.length).toBeGreaterThan(0)
      expect(result.errors[0].message).toContain("Invalid TTL duration unit")
    })

    it("SET TTL 60m parses as MONTHS (QuestDB case-insensitive)", () => {
      const result = parseToAst("ALTER MATERIALIZED VIEW mv SET TTL 60m")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.AlterMaterializedViewStatement
      expect(stmt.action.actionType).toBe("setTtl")
      expect((stmt.action as AST.AlterMaterializedViewSetTtl).ttl).toEqual({
        value: 60,
        unit: "MONTHS",
      })
    })

    it("should parse SET REFRESH LIMIT", () => {
      const result = parseToAst(
        "ALTER MATERIALIZED VIEW mv SET REFRESH LIMIT 24 HOURS",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.AlterMaterializedViewStatement
      expect(stmt.action.actionType).toBe("setRefreshLimit")
      expect(
        (stmt.action as AST.AlterMaterializedViewSetRefreshLimit).limit,
      ).toEqual({ value: 24, unit: "HOURS" })
    })

    it("should parse SET REFRESH MANUAL", () => {
      const result = parseToAst("ALTER MATERIALIZED VIEW mv SET REFRESH MANUAL")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.AlterMaterializedViewStatement
      expect(stmt.action.actionType).toBe("setRefresh")
      expect(
        (stmt.action as AST.AlterMaterializedViewSetRefresh).refresh?.mode,
      ).toBe("manual")
    })
  })

  describe("DROP MATERIALIZED VIEW", () => {
    it("should parse DROP MATERIALIZED VIEW", () => {
      const result = parseToAst("DROP MATERIALIZED VIEW mv")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.DropMaterializedViewStatement
      expect(stmt.type).toBe("dropMaterializedView")
      expect(stmt.view.parts).toEqual(["mv"])
    })

    it("should parse DROP MATERIALIZED VIEW IF EXISTS", () => {
      const result = parseToAst("DROP MATERIALIZED VIEW IF EXISTS mv")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.DropMaterializedViewStatement
      expect(stmt.ifExists).toBe(true)
    })
  })

  describe("REFRESH MATERIALIZED VIEW", () => {
    it("should parse REFRESH MATERIALIZED VIEW (no mode)", () => {
      const result = parseToAst("REFRESH MATERIALIZED VIEW mv")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.RefreshMaterializedViewStatement
      expect(stmt.type).toBe("refreshMaterializedView")
      expect(stmt.view.parts).toEqual(["mv"])
    })

    it("should parse REFRESH MATERIALIZED VIEW FULL", () => {
      const result = parseToAst("REFRESH MATERIALIZED VIEW mv FULL")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.RefreshMaterializedViewStatement
      expect(stmt.mode).toBe("full")
    })

    it("should parse REFRESH MATERIALIZED VIEW INCREMENTAL", () => {
      const result = parseToAst("REFRESH MATERIALIZED VIEW mv INCREMENTAL")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.RefreshMaterializedViewStatement
      expect(stmt.mode).toBe("incremental")
    })

    it("should parse REFRESH MATERIALIZED VIEW RANGE", () => {
      const result = parseToAst(
        "REFRESH MATERIALIZED VIEW mv RANGE FROM '2024-01-01' TO '2024-02-01'",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.RefreshMaterializedViewStatement
      expect(stmt.mode).toBe("range")
      expect(stmt.from).toBe("2024-01-01")
      expect(stmt.to).toBe("2024-02-01")
    })
  })

  describe("Materialized View round-trip", () => {
    const queries = [
      "CREATE MATERIALIZED VIEW mv AS (SELECT avg(price) FROM trades SAMPLE BY 1h) PARTITION BY DAY",
      "CREATE MATERIALIZED VIEW IF NOT EXISTS mv AS (SELECT * FROM t SAMPLE BY 1d) PARTITION BY MONTH",
      "CREATE MATERIALIZED VIEW mv WITH BASE trades AS (SELECT avg(price) FROM trades SAMPLE BY 1h) PARTITION BY DAY",
      "CREATE MATERIALIZED VIEW mv REFRESH IMMEDIATE AS (SELECT * FROM t SAMPLE BY 1h) PARTITION BY HOUR",
      "CREATE MATERIALIZED VIEW mv REFRESH MANUAL DEFERRED AS (SELECT * FROM t SAMPLE BY 1d) PARTITION BY DAY",
      "DROP MATERIALIZED VIEW mv",
      "DROP MATERIALIZED VIEW IF EXISTS mv",
      "REFRESH MATERIALIZED VIEW mv",
      "REFRESH MATERIALIZED VIEW mv FULL",
      "REFRESH MATERIALIZED VIEW mv INCREMENTAL",
      "ALTER MATERIALIZED VIEW mv ALTER COLUMN sym ADD INDEX",
      "ALTER MATERIALIZED VIEW mv SET TTL 30 DAYS",
    ]

    for (const query of queries) {
      it(`should round-trip: ${query}`, () => {
        const result1 = parseToAst(query)
        expect(result1.errors).toHaveLength(0)

        const sql = toSql(result1.ast[0])
        const result2 = parseToAst(sql)
        expect(result2.errors).toHaveLength(0)
        expect(result2.ast[0].type).toBe(result1.ast[0].type)
      })
    }
  })

  // ===========================================================================
  // Miscellaneous Gaps
  // ===========================================================================

  describe("DECLARE clause", () => {
    it("should parse basic DECLARE as clause of SELECT", () => {
      const result = parseToAst("DECLARE @x := 1 SELECT @x FROM t")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.type).toBe("select")
      expect(stmt.declare).toBeDefined()
      expect(stmt.declare?.assignments).toHaveLength(1)
      expect(stmt.declare?.assignments[0].name).toBe("x")
    })

    it("should parse multiple DECLARE assignments", () => {
      const result = parseToAst("DECLARE @x := 1, @y := 2 SELECT @x, @y FROM t")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.declare?.assignments).toHaveLength(2)
    })

    it("should parse DECLARE with OVERRIDABLE", () => {
      const result = parseToAst("DECLARE OVERRIDABLE @x := 1 SELECT @x FROM t")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.declare?.assignments[0].overridable).toBe(true)
    })

    it("should allow reserved keywords as variable names via VariableReference token", () => {
      // The lexer captures @select, @window, @from etc. as single VariableReference tokens
      const reservedKeywordVars = [
        "DECLARE @select := 5 SELECT @select",
        "DECLARE @window := 100 SELECT @window FROM t",
        "DECLARE @from := '2024-01-01' SELECT * FROM t WHERE ts > @from",
        "DECLARE @end := '2024-12-31' SELECT * FROM t WHERE ts < @end",
        "DECLARE @limit := 10 SELECT * FROM t LIMIT @limit",
      ]
      for (const sql of reservedKeywordVars) {
        const result = parseToAst(sql)
        expect(result.errors).toHaveLength(0)
      }
    })

    it("should round-trip DECLARE with reserved keyword variable names", () => {
      const queries = [
        "DECLARE @select := 5 SELECT @select",
        "DECLARE @limit := 10 SELECT * FROM t LIMIT @limit",
        "DECLARE @from := '2024-01-01' SELECT * FROM t WHERE ts > @from",
      ]
      for (const sql of queries) {
        const result1 = parseToAst(sql)
        expect(result1.errors).toHaveLength(0)

        const regenerated = toSql(result1.ast[0])
        const result2 = parseToAst(regenerated)
        expect(result2.errors).toHaveLength(0)
        expect(result2.ast[0].type).toBe("select")

        const stmt1 = result1.ast[0] as AST.SelectStatement
        const stmt2 = result2.ast[0] as AST.SelectStatement
        expect(stmt2.declare?.assignments.map((a) => a.name)).toEqual(
          stmt1.declare?.assignments.map((a) => a.name),
        )
      }
    })

    it("should allow @variable in SAMPLE BY clause", () => {
      const result = parseToAst(
        "DECLARE @period := 1h SELECT * FROM t SAMPLE BY @period",
      )
      expect(result.errors).toHaveLength(0)
    })

    it("should allow @variable as table source", () => {
      const result = parseToAst(
        "DECLARE @tbl := (SELECT * FROM t) SELECT * FROM @tbl",
      )
      expect(result.errors).toHaveLength(0)
    })
  })

  describe("EXPLAIN statement", () => {
    it("should parse basic EXPLAIN", () => {
      const result = parseToAst("EXPLAIN SELECT * FROM t")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.ExplainStatement
      expect(stmt.type).toBe("explain")
      expect(stmt.statement.type).toBe("select")
    })

    it("should parse EXPLAIN with FORMAT", () => {
      const result = parseToAst("EXPLAIN (FORMAT JSON) SELECT * FROM t")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.ExplainStatement
      expect(stmt.type).toBe("explain")
      expect(stmt.format).toBe("JSON")
    })

    it("should parse EXPLAIN with FORMAT TEXT", () => {
      const result = parseToAst("EXPLAIN (FORMAT TEXT) SELECT * FROM t")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.ExplainStatement
      expect(stmt.format).toBe("TEXT")
    })
  })

  describe("DurationLiteral units", () => {
    it("should lex all duration units", () => {
      const units = [
        "1s",
        "1m",
        "1h",
        "1H",
        "1d",
        "1w",
        "1M",
        "1y",
        "1n",
        "1N",
        "1T",
        "1U",
        "1u",
      ]
      for (const unit of units) {
        const result = parseToAst(`SELECT * FROM t SAMPLE BY ${unit}`)
        expect(result.errors).toHaveLength(0)
      }
    })
  })

  describe("Miscellaneous round-trip", () => {
    const queries = [
      "DECLARE @x := 1 SELECT @x FROM t",
      "DECLARE @x := 1, @y := 2 SELECT @x, @y FROM t",
      "DECLARE OVERRIDABLE @x := 1 SELECT @x FROM t",
      "EXPLAIN SELECT * FROM t",
      "EXPLAIN (FORMAT JSON) SELECT * FROM t",
    ]

    for (const query of queries) {
      it(`should round-trip: ${query}`, () => {
        const result1 = parseToAst(query)
        expect(result1.errors).toHaveLength(0)

        const sql = toSql(result1.ast[0])
        const result2 = parseToAst(sql)
        expect(result2.errors).toHaveLength(0)
        expect(result2.ast[0].type).toBe(result1.ast[0].type)
      })
    }
  })

  // ===========================================================================
  // User/Auth Management
  // ===========================================================================

  describe("User/Auth statements", () => {
    it("should parse CREATE USER", () => {
      const result = parseToAst("CREATE USER alice")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CreateUserStatement
      expect(stmt.type).toBe("createUser")
      expect(stmt.user.parts).toEqual(["alice"])
    })

    it("should parse CREATE USER WITH PASSWORD", () => {
      const result = parseToAst("CREATE USER alice WITH PASSWORD 'secret'")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CreateUserStatement
      expect(stmt.password).toBe("secret")
    })

    it("should parse CREATE USER NO PASSWORD", () => {
      const result = parseToAst("CREATE USER alice WITH NO PASSWORD")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CreateUserStatement
      expect(stmt.noPassword).toBe(true)
    })

    it("should parse CREATE GROUP", () => {
      const result = parseToAst("CREATE GROUP admins")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CreateGroupStatement
      expect(stmt.type).toBe("createGroup")
    })

    it("should parse CREATE SERVICE ACCOUNT", () => {
      const result = parseToAst("CREATE SERVICE ACCOUNT svc1")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CreateServiceAccountStatement
      expect(stmt.type).toBe("createServiceAccount")
    })

    it("should parse ALTER USER ENABLE", () => {
      const result = parseToAst("ALTER USER alice ENABLE")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.AlterUserStatement
      expect(stmt.type).toBe("alterUser")
      expect(stmt.action.actionType).toBe("enable")
    })

    it("should parse ALTER USER DISABLE", () => {
      const result = parseToAst("ALTER USER alice DISABLE")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.AlterUserStatement
      expect(stmt.action.actionType).toBe("disable")
    })

    it("should parse ALTER USER CREATE TOKEN TYPE JWK WITH PUBLIC KEY", () => {
      const result = parseToAst(
        "ALTER USER alice CREATE TOKEN TYPE JWK WITH PUBLIC KEY X 'abc' Y 'def'",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.AlterUserStatement
      expect(stmt.action.actionType).toBe("createToken")
      if (stmt.action.actionType === "createToken") {
        expect(stmt.action.tokenType).toBe("JWK")
        expect(stmt.action.publicKeyX).toBe("abc")
        expect(stmt.action.publicKeyY).toBe("def")
      }
    })

    it("should parse ALTER USER CREATE TOKEN TYPE REST WITH TTL REFRESH TRANSIENT", () => {
      const result = parseToAst(
        "ALTER USER alice CREATE TOKEN TYPE REST WITH TTL '30d' REFRESH TRANSIENT",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.AlterUserStatement
      expect(stmt.action.actionType).toBe("createToken")
      if (stmt.action.actionType === "createToken") {
        expect(stmt.action.tokenType).toBe("REST")
        expect(stmt.action.ttl).toBe("30d")
        expect(stmt.action.refresh).toBe(true)
        expect(stmt.action.transient).toBe(true)
      }
    })

    it("should parse ALTER SERVICE ACCOUNT CREATE TOKEN TYPE REST TRANSIENT", () => {
      const result = parseToAst(
        "ALTER SERVICE ACCOUNT svc CREATE TOKEN TYPE REST WITH TTL '1d' TRANSIENT",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.AlterServiceAccountStatement
      expect(stmt.action.actionType).toBe("createToken")
      if (stmt.action.actionType === "createToken") {
        expect(stmt.action.transient).toBe(true)
      }
    })

    it("should round-trip ALTER USER CREATE TOKEN TYPE JWK WITH PUBLIC KEY", () => {
      const result = parseToAst(
        "ALTER USER alice CREATE TOKEN TYPE JWK WITH PUBLIC KEY X 'abc' Y 'def'",
      )
      const sql = toSql(result.ast[0])
      expect(sql).toBe(
        "ALTER USER alice CREATE TOKEN TYPE JWK WITH PUBLIC KEY X 'abc' Y 'def'",
      )
    })

    it("should round-trip ALTER USER CREATE TOKEN TYPE REST TRANSIENT", () => {
      const result = parseToAst(
        "ALTER USER alice CREATE TOKEN TYPE REST WITH TTL '30d' REFRESH TRANSIENT",
      )
      const sql = toSql(result.ast[0])
      expect(sql).toBe(
        "ALTER USER alice CREATE TOKEN TYPE REST WITH TTL '30d' REFRESH TRANSIENT",
      )
    })

    it("should parse DROP USER", () => {
      const result = parseToAst("DROP USER alice")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.DropUserStatement
      expect(stmt.type).toBe("dropUser")
    })

    it("should parse DROP USER IF EXISTS", () => {
      const result = parseToAst("DROP USER IF EXISTS alice")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.DropUserStatement
      expect(stmt.ifExists).toBe(true)
    })

    it("should parse DROP GROUP", () => {
      const result = parseToAst("DROP GROUP admins")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("dropGroup")
    })

    it("should parse DROP SERVICE ACCOUNT", () => {
      const result = parseToAst("DROP SERVICE ACCOUNT svc1")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("dropServiceAccount")
    })

    it("should parse ADD USER TO group", () => {
      const result = parseToAst("ADD USER alice TO admins")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.AddUserStatement
      expect(stmt.type).toBe("addUser")
      expect(stmt.user.parts).toEqual(["alice"])
    })

    it("should parse REMOVE USER FROM group", () => {
      const result = parseToAst("REMOVE USER alice FROM admins")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.RemoveUserStatement
      expect(stmt.type).toBe("removeUser")
    })

    it("should parse ASSUME SERVICE ACCOUNT", () => {
      const result = parseToAst("ASSUME SERVICE ACCOUNT svc1")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("assumeServiceAccount")
    })

    it("should parse EXIT SERVICE ACCOUNT", () => {
      const result = parseToAst("EXIT SERVICE ACCOUNT svc1")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("exitServiceAccount")
    })

    it("should parse GRANT permissions", () => {
      const result = parseToAst("GRANT SELECT ON ALL TABLES TO alice")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.GrantStatement
      expect(stmt.type).toBe("grant")
      expect(stmt.permissions).toContain("SELECT")
    })

    it("should parse REVOKE permissions", () => {
      const result = parseToAst("REVOKE SELECT ON ALL TABLES FROM alice")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.RevokeStatement
      expect(stmt.type).toBe("revoke")
    })

    it("should parse GRANT ASSUME SERVICE ACCOUNT", () => {
      const result = parseToAst("GRANT ASSUME SERVICE ACCOUNT svc1 TO alice")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("grantAssumeServiceAccount")
    })

    it("should parse REVOKE ASSUME SERVICE ACCOUNT", () => {
      const result = parseToAst("REVOKE ASSUME SERVICE ACCOUNT svc1 FROM alice")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("revokeAssumeServiceAccount")
    })
  })

  describe("User/Auth round-trip", () => {
    const queries = [
      "CREATE USER alice",
      "CREATE USER alice WITH NO PASSWORD",
      "CREATE GROUP admins",
      "CREATE SERVICE ACCOUNT svc1",
      "ALTER USER alice ENABLE",
      "ALTER USER alice DISABLE",
      "DROP USER alice",
      "DROP USER IF EXISTS alice",
      "DROP GROUP admins",
      "DROP SERVICE ACCOUNT svc1",
      "ADD USER alice TO admins",
      "REMOVE USER alice FROM admins",
      "ASSUME SERVICE ACCOUNT svc1",
      "EXIT SERVICE ACCOUNT svc1",
      "GRANT ASSUME SERVICE ACCOUNT svc1 TO alice",
      "REVOKE ASSUME SERVICE ACCOUNT svc1 FROM alice",
    ]

    for (const query of queries) {
      it(`should round-trip: ${query}`, () => {
        const result1 = parseToAst(query)
        expect(result1.errors).toHaveLength(0)

        const sql = toSql(result1.ast[0])
        const result2 = parseToAst(sql)
        expect(result2.errors).toHaveLength(0)
        expect(result2.ast[0].type).toBe(result1.ast[0].type)
      })
    }
  })

  // ===========================================================================
  // Administrative Operations
  // ===========================================================================

  describe("Admin operations", () => {
    it("should parse CHECKPOINT CREATE", () => {
      const result = parseToAst("CHECKPOINT CREATE")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CheckpointStatement
      expect(stmt.type).toBe("checkpoint")
      expect(stmt.action).toBe("create")
    })

    it("should parse CHECKPOINT RELEASE", () => {
      const result = parseToAst("CHECKPOINT RELEASE")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CheckpointStatement
      expect(stmt.action).toBe("release")
    })

    it("should parse SNAPSHOT PREPARE", () => {
      const result = parseToAst("SNAPSHOT PREPARE")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SnapshotStatement
      expect(stmt.type).toBe("snapshot")
      expect(stmt.action).toBe("prepare")
    })

    it("should parse SNAPSHOT COMPLETE", () => {
      const result = parseToAst("SNAPSHOT COMPLETE")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SnapshotStatement
      expect(stmt.action).toBe("complete")
    })

    it("should parse VACUUM TABLE", () => {
      const result = parseToAst("VACUUM TABLE trades")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.VacuumTableStatement
      expect(stmt.type).toBe("vacuumTable")
      expect(stmt.table.parts).toEqual(["trades"])
    })

    it("should parse RESUME WAL", () => {
      const result = parseToAst("RESUME WAL")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("resumeWal")
    })

    it("should parse REINDEX TABLE", () => {
      const result = parseToAst("REINDEX TABLE trades")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.ReindexTableStatement
      expect(stmt.type).toBe("reindexTable")
      expect(stmt.table.parts).toEqual(["trades"])
    })

    it("should parse REINDEX TABLE with LOCK EXCLUSIVE", () => {
      const result = parseToAst("REINDEX TABLE trades LOCK EXCLUSIVE")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.ReindexTableStatement
      expect(stmt.lockExclusive).toBe(true)
    })

    it("should parse CANCEL QUERY", () => {
      const result = parseToAst("CANCEL QUERY 'abc123'")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CancelQueryStatement
      expect(stmt.type).toBe("cancelQuery")
      expect(stmt.queryId).toBe("abc123")
    })

    it("should parse COPY table FROM file", () => {
      const result = parseToAst("COPY trades FROM '/tmp/data.csv'")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CopyFromStatement
      expect(stmt.type).toBe("copyFrom")
      expect(stmt.table.parts).toEqual(["trades"])
      expect(stmt.file).toBe("/tmp/data.csv")
    })

    it("should serialize RESUME WAL FROM TRANSACTION", () => {
      const stmt: AST.ResumeWalStatement = {
        type: "resumeWal",
        fromTransaction: 5,
      }
      expect(toSql(stmt)).toBe("RESUME WAL FROM TRANSACTION 5")
    })

    it("should serialize RESUME WAL FROM TXN", () => {
      const stmt: AST.ResumeWalStatement = {
        type: "resumeWal",
        fromTxn: 10,
      }
      expect(toSql(stmt)).toBe("RESUME WAL FROM TXN 10")
    })

    it("should serialize RESUME WAL with both fields using fromTransaction", () => {
      const stmt: AST.ResumeWalStatement = {
        type: "resumeWal",
        fromTransaction: 5,
        fromTxn: 10,
      }
      // fromTransaction takes precedence (else-if)
      expect(toSql(stmt)).toBe("RESUME WAL FROM TRANSACTION 5")
    })
  })

  describe("Admin operations round-trip", () => {
    const queries = [
      "CHECKPOINT CREATE",
      "CHECKPOINT RELEASE",
      "SNAPSHOT PREPARE",
      "SNAPSHOT COMPLETE",
      "VACUUM TABLE trades",
      "RESUME WAL",
      "REINDEX TABLE trades",
      "REINDEX TABLE trades LOCK EXCLUSIVE",
    ]

    for (const query of queries) {
      it(`should round-trip: ${query}`, () => {
        const result1 = parseToAst(query)
        expect(result1.errors).toHaveLength(0)

        const sql = toSql(result1.ast[0])
        const result2 = parseToAst(sql)
        expect(result2.errors).toHaveLength(0)
        expect(result2.ast[0].type).toBe(result1.ast[0].type)
      })
    }

    it("COPY TO round-trip: PARTITION_BY value is NOT quoted", () => {
      const sql = "COPY trades TO '/export/trades' WITH PARTITION_BY MONTH"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)

      const roundtrip = toSql(result.ast[0])
      expect(roundtrip).toContain("PARTITION_BY MONTH")
      expect(roundtrip).not.toContain("PARTITION_BY 'MONTH'")

      const result2 = parseToAst(roundtrip)
      expect(result2.errors).toHaveLength(0)
    })

    it("COPY TO round-trip: FORMAT, PARTITION_BY and COMPRESSION_CODEC are NOT quoted", () => {
      const sql =
        "COPY trades TO '/export/trades' WITH FORMAT PARQUET " +
        "PARTITION_BY MONTH COMPRESSION_CODEC ZSTD"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)

      const roundtrip = toSql(result.ast[0])
      expect(roundtrip).toContain("FORMAT PARQUET")
      expect(roundtrip).toContain("PARTITION_BY MONTH")
      expect(roundtrip).toContain("COMPRESSION_CODEC ZSTD")

      const result2 = parseToAst(roundtrip)
      expect(result2.errors).toHaveLength(0)
    })

    it("COPY TO round-trip: PARQUET_VERSION accepts bare number literal", () => {
      const sql =
        "COPY trades TO '/export/trades' WITH FORMAT PARQUET PARQUET_VERSION 2"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)

      const roundtrip = toSql(result.ast[0])
      expect(roundtrip).toContain("PARQUET_VERSION 2")

      const result2 = parseToAst(roundtrip)
      expect(result2.errors).toHaveLength(0)
    })

    it("COPY FROM round-trip: string literal options are still quoted", () => {
      const sql = "COPY trades FROM '/data/trades.csv' WITH DELIMITER ','"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)

      const roundtrip = toSql(result.ast[0])
      expect(roundtrip).toContain("DELIMITER ','")

      const result2 = parseToAst(roundtrip)
      expect(result2.errors).toHaveLength(0)
    })

    it("COPY TO with subquery and all Parquet options", () => {
      const sql =
        "COPY (SELECT * FROM trades WHERE timestamp IN '2024') TO '/export/trades' " +
        "WITH FORMAT PARQUET PARTITION_BY MONTH COMPRESSION_CODEC ZSTD COMPRESSION_LEVEL 3 " +
        "ROW_GROUP_SIZE 100000 DATA_PAGE_SIZE 1048576 STATISTICS_ENABLED true PARQUET_VERSION 2 " +
        "RAW_ARRAY_ENCODING true"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)

      const roundtrip = toSql(result.ast[0])
      const result2 = parseToAst(roundtrip)
      expect(result2.errors).toHaveLength(0)
    })
  })

  // ===========================================================================
  // Parser fixes
  // ===========================================================================

  describe("Parser fixes", () => {
    // --- Fix 1: ARRAY literals ---

    it("should parse basic ARRAY literal", () => {
      const result = parseToAst("SELECT ARRAY[1, 2, 3] FROM t")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      expect(stmt.type).toBe("select")
      if (stmt.type === "select") {
        const col = stmt.columns[0]
        if (col.type === "selectItem") {
          expect(col.expression.type).toBe("arrayLiteral")
          if (col.expression.type === "arrayLiteral") {
            expect(col.expression.elements).toHaveLength(3)
          }
        }
      }
    })

    it("should parse nested ARRAY literal", () => {
      const result = parseToAst("SELECT ARRAY[[1,2],[3,4]] FROM t")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      expect(stmt.type).toBe("select")
      if (stmt.type === "select") {
        const col = stmt.columns[0]
        if (col.type === "selectItem") {
          expect(col.expression.type).toBe("arrayLiteral")
          if (col.expression.type === "arrayLiteral") {
            expect(col.expression.elements).toHaveLength(2)
          }
        }
      }
    })

    it("should parse ARRAY literal in INSERT VALUES", () => {
      const result = parseToAst("INSERT INTO t VALUES (ARRAY[1.0, 2.0])")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("insert")
    })

    // --- Fix 2: Time unit + WINDOW JOIN ---

    it("should parse WINDOW JOIN with time units in RANGE BETWEEN", () => {
      const result = parseToAst(
        "SELECT * FROM t1 WINDOW JOIN t2 ON ts RANGE BETWEEN 1 minute PRECEDING AND 1 minute FOLLOWING",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      expect(stmt.type).toBe("select")
      if (stmt.type === "select") {
        const join = stmt.from?.[0].joins?.[0]
        expect(join?.joinType).toBe("window")
        expect(join?.range).toBeDefined()
      }
    })

    it("should parse window frame with ROWS BETWEEN (regression)", () => {
      const result = parseToAst(
        "SELECT avg(price) OVER (ORDER BY ts ROWS BETWEEN 5 PRECEDING AND CURRENT ROW) FROM t",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // --- Fix 3: SELECT *, expr ---

    it("should parse SELECT *, expr with window function", () => {
      const result = parseToAst(
        "SELECT *, rank() OVER (PARTITION BY symbol ORDER BY ts DESC) as rn FROM trades",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      expect(stmt.type).toBe("select")
    })

    it("should parse SELECT expr, * (star not first)", () => {
      const result = parseToAst("SELECT amount, * FROM btc_trades")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      expect(stmt.type).toBe("select")
      if (stmt.type === "select") {
        expect(stmt.columns).toHaveLength(2)
        expect(stmt.columns[0].type).toBe("selectItem")
        expect(stmt.columns[1].type).toBe("star")
      }
    })

    it("should roundtrip SELECT expr, *", () => {
      const result = parseToAst("SELECT amount, * FROM btc_trades")
      expect(result.errors).toHaveLength(0)
      const sql = toSql(result.ast[0])
      expect(sql).toBe("SELECT amount, * FROM btc_trades")
    })

    it("should parse SELECT with star in middle of select list", () => {
      const result = parseToAst("SELECT symbol, *, price FROM btc_trades")
      expect(result.errors).toHaveLength(0)
      if (result.ast[0].type === "select") {
        expect(result.ast[0].columns).toHaveLength(3)
        expect(result.ast[0].columns[0].type).toBe("selectItem")
        expect(result.ast[0].columns[1].type).toBe("star")
        expect(result.ast[0].columns[2].type).toBe("selectItem")
      }
    })

    it("should parse SELECT with multiple expressions before star", () => {
      const result = parseToAst("SELECT a, b, c, * FROM t")
      expect(result.errors).toHaveLength(0)
      if (result.ast[0].type === "select") {
        expect(result.ast[0].columns).toHaveLength(4)
        expect(result.ast[0].columns[3].type).toBe("star")
      }
    })

    // --- Fix 4: Array column types ---

    it("should parse CREATE TABLE with single-dimension array column type", () => {
      const result = parseToAst("CREATE TABLE t (id INT, vals DOUBLE[])")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("createTable")
      if (result.ast[0].type === "createTable") {
        expect(result.ast[0].columns).toHaveLength(2)
      }
    })

    it("should parse CREATE TABLE with multi-dimension array column type", () => {
      const result = parseToAst("CREATE TABLE t (id INT, matrix DOUBLE[][])")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("createTable")
      if (result.ast[0].type === "createTable") {
        expect(result.ast[0].columns).toHaveLength(2)
      }
    })

    // --- Fix 5: DurationLiteral TTL + RENAME ---

    it("should parse ALTER TABLE SET TTL with DurationLiteral", () => {
      const result = parseToAst("ALTER TABLE t SET TTL 2w")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.AlterTableStatement
      expect(stmt.type).toBe("alterTable")
    })

    it("should parse RENAME TABLE with string literal table names", () => {
      const result = parseToAst("RENAME TABLE 'old_name' TO 'new_name'")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("renameTable")
    })

    // --- Fix 6: Simple CASE ---

    it("should parse simple CASE expression", () => {
      const result = parseToAst(
        "SELECT CASE status WHEN 1 THEN 'active' WHEN 2 THEN 'inactive' ELSE 'unknown' END FROM t",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      expect(stmt.type).toBe("select")
      if (stmt.type === "select") {
        const col = stmt.columns[0]
        if (col.type === "selectItem") {
          expect(col.expression.type).toBe("case")
          if (col.expression.type === "case") {
            expect(col.expression.operand).toBeDefined()
            expect(col.expression.whenClauses).toHaveLength(2)
            expect(col.expression.elseClause).toBeDefined()
          }
        }
      }
    })

    it("should parse searched CASE expression (regression)", () => {
      const result = parseToAst(
        "SELECT CASE WHEN x > 0 THEN 'pos' ELSE 'neg' END FROM t",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      expect(stmt.type).toBe("select")
      if (stmt.type === "select") {
        const col = stmt.columns[0]
        if (col.type === "selectItem") {
          expect(col.expression.type).toBe("case")
          if (col.expression.type === "case") {
            expect(col.expression.operand).toBeUndefined()
            expect(col.expression.whenClauses).toHaveLength(1)
            expect(col.expression.elseClause).toBeDefined()
          }
        }
      }
    })

    // --- Fix 8-10: DECLARE, PARTITION BY WEEK ---

    it("should REJECT DECLARE assignments using `=` (server requires `:=`)", () => {
      const result = parseToAst(
        "DECLARE @cutoff = '2024-01-01' SELECT * FROM t WHERE ts < @cutoff",
      )
      expect(result.errors.length).toBeGreaterThan(0)
    })

    it("should parse CREATE MATERIALIZED VIEW with PARTITION BY WEEK", () => {
      const result = parseToAst(
        "CREATE MATERIALIZED VIEW mv AS (SELECT * FROM t SAMPLE BY 1d) PARTITION BY WEEK",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CreateMaterializedViewStatement
      expect(stmt.type).toBe("createMaterializedView")
    })

    // --- Fix 11: CREATE GROUP WITH EXTERNAL ALIAS ---

    it("should parse CREATE GROUP WITH EXTERNAL ALIAS", () => {
      const result = parseToAst(
        "CREATE GROUP mygroup WITH EXTERNAL ALIAS 'ext_alias'",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CreateGroupStatement
      expect(stmt.type).toBe("createGroup")
      expect(stmt.externalAlias).toBeDefined()
    })

    it("should parse CREATE GROUP without alias (regression)", () => {
      const result = parseToAst("CREATE GROUP mygroup")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CreateGroupStatement
      expect(stmt.type).toBe("createGroup")
    })

    // --- Fix 13: Array subscript slices ---

    it("should parse array subscript with open-ended slice (start:)", () => {
      const result = parseToAst("SELECT arr[2:] FROM t")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    it("should parse array subscript with open-ended slice (: end)", () => {
      // `arr[:5]` (no space) is an index by bind variable `:5`, as on the
      // server (ArrayTest:4428), see tests/bind-variables.test.ts
      const result = parseToAst("SELECT arr[: 5] FROM t")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    it("should parse array subscript with full slice (start:end)", () => {
      const result = parseToAst("SELECT arr[1:3] FROM t")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    it("should parse simple array subscript (regression)", () => {
      const result = parseToAst("SELECT arr[1] FROM t")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // --- Fix 14: REINDEX with string partition ---

    it("should parse REINDEX TABLE with string PARTITION", () => {
      const result = parseToAst("REINDEX TABLE t PARTITION '2021-12-17'")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.ReindexTableStatement
      expect(stmt.type).toBe("reindexTable")
      expect(stmt.table.parts).toEqual(["t"])
    })

    // --- GRANT COMPILE VIEW ---

    it("should parse GRANT COMPILE VIEW ON target TO user", () => {
      const result = parseToAst("GRANT COMPILE VIEW ON my_view TO username")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.GrantStatement
      expect(stmt.type).toBe("grant")
      expect(stmt.permissions).toBeDefined()
    })

    // --- OWNED BY string literal ---

    it("should parse CREATE TABLE with OWNED BY string literal", () => {
      const result = parseToAst(
        "CREATE TABLE trades (symbol SYMBOL, price DOUBLE, ts TIMESTAMP) timestamp(ts) PARTITION BY DAY OWNED BY 'admin'",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CreateTableStatement
      expect(stmt.type).toBe("createTable")
      expect(stmt.ownedBy).toBeDefined()
    })

    // --- Schema-qualified function calls (identifierExpression) ---

    it("should parse schema-qualified function call", () => {
      const result = parseToAst("SELECT pg_catalog.version()")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const col = (stmt.columns[0] as AST.ExpressionSelectItem)
        .expression as AST.FunctionCall
      expect(col.type).toBe("function")
      expect(col.name).toBe("pg_catalog.version")
      expect(col.args).toHaveLength(0)
    })

    it("should parse schema-qualified function call with args", () => {
      const result = parseToAst("SELECT my_schema.my_func(1, 2)")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const col = (stmt.columns[0] as AST.ExpressionSelectItem)
        .expression as AST.FunctionCall
      expect(col.type).toBe("function")
      expect(col.name).toBe("my_schema.my_func")
      expect(col.args).toHaveLength(2)
    })

    it("should parse 3-part qualified function call", () => {
      const result = parseToAst("SELECT a.b.c()")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const col = (stmt.columns[0] as AST.ExpressionSelectItem)
        .expression as AST.FunctionCall
      expect(col.type).toBe("function")
      expect(col.name).toBe("a.b.c")
    })

    it("should parse qualified name as column reference without parens", () => {
      const result = parseToAst("SELECT pg_catalog.version FROM t")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const col = (stmt.columns[0] as AST.ExpressionSelectItem)
        .expression as AST.ColumnRef
      expect(col.type).toBe("column")
      expect(col.name.parts).toEqual(["pg_catalog", "version"])
    })

    it("should still parse regular function calls", () => {
      const result = parseToAst("SELECT count(*), sum(price), now() FROM t")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const col0 = (stmt.columns[0] as AST.ExpressionSelectItem)
        .expression as AST.FunctionCall
      const col1 = (stmt.columns[1] as AST.ExpressionSelectItem)
        .expression as AST.FunctionCall
      const col2 = (stmt.columns[2] as AST.ExpressionSelectItem)
        .expression as AST.FunctionCall
      expect(col0.type).toBe("function")
      expect(col0.name).toBe("count")
      expect(col0.star).toBe(true)
      expect(col1.type).toBe("function")
      expect(col1.name).toBe("sum")
      expect(col2.type).toBe("function")
      expect(col2.name).toBe("now")
    })

    it("should still parse left() and right() as functions", () => {
      const result = parseToAst("SELECT left(name, 3), right(name, 2) FROM t")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const col0 = (stmt.columns[0] as AST.ExpressionSelectItem)
        .expression as AST.FunctionCall
      const col1 = (stmt.columns[1] as AST.ExpressionSelectItem)
        .expression as AST.FunctionCall
      expect(col0.type).toBe("function")
      expect(col0.name).toBe("left")
      expect(col1.type).toBe("function")
      expect(col1.name).toBe("right")
    })

    it("should parse tables() as function call and tables as column", () => {
      const result1 = parseToAst("SELECT * FROM tables()")
      expect(result1.errors).toHaveLength(0)

      const result2 = parseToAst("SELECT tables FROM t")
      expect(result2.errors).toHaveLength(0)
      const col = (
        (result2.ast[0] as AST.SelectStatement)
          .columns[0] as AST.ExpressionSelectItem
      ).expression
      expect(col.type).toBe("column")
    })

    it("should round-trip schema-qualified function call", () => {
      const result = parseToAst("SELECT pg_catalog.version()")
      expect(result.errors).toHaveLength(0)
      const sql = toSql(result.ast[0])
      expect(sql).toContain("pg_catalog.version()")
    })

    // --- IN expression forms ---

    it("should parse IN with bare function call (no parens)", () => {
      const result = parseToAst("SELECT * FROM t WHERE ts IN today()")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const where = stmt.where as AST.InExpression
      expect(where.type).toBe("in")
      expect(where.parenthesized).toBeFalsy()
    })

    it("should parse IN with parenthesized list", () => {
      const result = parseToAst("SELECT * FROM t WHERE x IN (1, 2, 3)")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const where = stmt.where as AST.InExpression
      expect(where.type).toBe("in")
      expect(where.parenthesized).toBe(true)
      expect(where.values).toHaveLength(3)
    })

    it("should round-trip IN bare form without adding parens", () => {
      const result = parseToAst("SELECT * FROM t WHERE ts IN today()")
      expect(result.errors).toHaveLength(0)
      const sql = toSql(result.ast[0])
      expect(sql).toContain("IN today()")
      expect(sql).not.toContain("IN (today())")
    })

    it("should round-trip IN parenthesized form with parens", () => {
      const result = parseToAst("SELECT * FROM t WHERE x IN (1, 2, 3)")
      expect(result.errors).toHaveLength(0)
      const sql = toSql(result.ast[0])
      expect(sql).toContain("IN (1, 2, 3)")
    })

    it("should parse NOT IN with bare function call", () => {
      const result = parseToAst("SELECT * FROM t WHERE ts NOT IN yesterday()")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const where = stmt.where as AST.InExpression
      expect(where.type).toBe("in")
      expect(where.not).toBe(true)
      expect(where.parenthesized).toBeFalsy()
    })

    it("should parse IN with string literal (date range)", () => {
      const result = parseToAst("SELECT * FROM t WHERE ts IN '2024-01-01'")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const where = stmt.where as AST.InExpression
      expect(where.type).toBe("in")
      expect(where.parenthesized).toBeFalsy()
    })

    it("should parse window function via identifierExpression", () => {
      const result = parseToAst(
        "SELECT first_value(price) OVER (PARTITION BY symbol ORDER BY ts) FROM trades",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const col = (stmt.columns[0] as AST.ExpressionSelectItem)
        .expression as AST.FunctionCall
      expect(col.type).toBe("function")
      expect(col.name).toBe("first_value")
      expect(col.over).toBeDefined()
    })

    it("should parse function with DISTINCT via identifierExpression", () => {
      const result = parseToAst("SELECT count_distinct(symbol) FROM trades")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(
        (stmt.columns[0] as AST.ExpressionSelectItem).expression.type,
      ).toBe("function")
    })
  })

  describe("Alias lookahead — identifier followed by LParen is not an alias", () => {
    const cases = [
      ["selectItem alias", "SELECT build()\n\nfunctions()"],
      [
        "selectItem alias after UNION",
        "SELECT 1 UNION SELECT 2\n\nfunctions()",
      ],
      ["tableRef alias (FROM)", "SELECT * FROM t\n\nfunctions()"],
      ["tableRef alias (JOIN)", "SELECT * FROM t JOIN b\n\nfunctions()"],
      ["tableRef alias (subquery)", "SELECT * FROM (SELECT 1)\n\nfunctions()"],
      ["tableRef alias (table func)", "tables()\n\nfunctions()"],
    ] as const

    it.each(cases)("%s", (_label, sql) => {
      const result = parse(sql)
      expect(result.parseErrors).toHaveLength(0)
      expect(result.cst?.children?.statement?.length).toBe(2)
    })
  })

  describe("Implicit SELECT with set operations", () => {
    it("should parse bare table UNION bare table", () => {
      const result = parseToAst("sensor_1 UNION sensor_2")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.type).toBe("select")
      expect(stmt.setOperations).toHaveLength(1)
      expect(stmt.setOperations?.[0].operator).toBe("UNION")
    })

    it("should parse bare table UNION ALL bare table", () => {
      const result = parseToAst("sensor_1 UNION ALL sensor_2")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.setOperations?.[0].operator).toBe("UNION")
      expect(stmt.setOperations?.[0].all).toBe(true)
    })

    it("should parse bare table EXCEPT bare table", () => {
      const result = parseToAst("sensor_1 EXCEPT sensor_2")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.setOperations?.[0].operator).toBe("EXCEPT")
    })

    it("should parse bare table EXCEPT ALL bare table", () => {
      const result = parseToAst("sensor_1 EXCEPT ALL sensor_2")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.setOperations?.[0].operator).toBe("EXCEPT")
      expect(stmt.setOperations?.[0].all).toBe(true)
    })

    it("should parse bare table INTERSECT bare table", () => {
      const result = parseToAst("sensor_1 INTERSECT sensor_2")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.setOperations?.[0].operator).toBe("INTERSECT")
    })

    it("should parse chained set operations: UNION then EXCEPT", () => {
      const result = parseToAst("query_1 UNION query_2 EXCEPT query_3")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.setOperations).toHaveLength(2)
      expect(stmt.setOperations?.[0].operator).toBe("UNION")
      expect(stmt.setOperations?.[1].operator).toBe("EXCEPT")
    })

    it("should parse bare table with WHERE then UNION", () => {
      const result = parseToAst("sensor_1 WHERE ID > 10 UNION sensor_2")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.where).toBeDefined()
      expect(stmt.setOperations).toHaveLength(1)
    })

    it("should parse parenthesized union: (t1 UNION t2) EXCEPT t3", () => {
      const result = parseToAst("(query_1 UNION query_2) EXCEPT query_3")
      expect(result.errors).toHaveLength(0)
    })

    it("should parse parenthesized union with LIMIT", () => {
      const result = parseToAst("(query_1 UNION query_2)\nLIMIT 3")
      expect(result.errors).toHaveLength(0)
    })

    it("should parse UNION with full SELECT on right side", () => {
      const result = parseToAst(
        "sensor_1 UNION SELECT * FROM sensor_2 WHERE id > 5",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.setOperations?.[0].select.type).toBe("select")
      expect(stmt.setOperations?.[0].select.where).toBeDefined()
    })
  })

  describe("Incomplete implicit SELECT produces partial AST", () => {
    it("should produce AST for incomplete 'table WHERE'", () => {
      const result = parseToAst("core_price WHERE ")
      // Should produce a partial AST even though the query is incomplete
      expect(result.ast.length).toBeGreaterThan(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.type).toBe("select")
      expect(stmt.implicit).toBe(true)
    })

    it("should produce AST with table reference for incomplete implicit select", () => {
      const result = parseToAst("trades WHERE price > ")
      expect(result.ast.length).toBeGreaterThan(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.type).toBe("select")
      expect(stmt.implicit).toBe(true)
    })

    it("should produce AST for bare table name only", () => {
      const result = parseToAst("trades")
      expect(result.ast.length).toBeGreaterThan(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.type).toBe("select")
      expect(stmt.implicit).toBe(true)
    })

    it("should produce AST for incomplete implicit select after semicolon", () => {
      const result = parseToAst("SELECT 1; core_price WHERE ")
      expect(result.ast.length).toBeGreaterThan(0)
      // First statement is complete SELECT
      expect(result.ast[0].type).toBe("select")
    })
  })

  describe("Parenthesized SHOW as table source", () => {
    it("should parse (SHOW PARAMETERS) WHERE ...", () => {
      const result = parseToAst("(SHOW PARAMETERS) WHERE reloadable = true")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.type).toBe("select")
      expect(stmt.where).toBeDefined()
      // The from source is a SHOW statement
      const tableSource = stmt.from?.[0].table as AST.ShowStatement
      expect(tableSource.type).toBe("show")
      expect(tableSource.showType).toBe("parameters")
    })

    it("should parse (SHOW PARAMETERS) WHERE with complex filter", () => {
      const result = parseToAst(
        "(SHOW PARAMETERS) WHERE value_source <> 'default'",
      )
      expect(result.errors).toHaveLength(0)
    })

    it("should parse (SHOW PARAMETERS) WHERE ... ORDER BY", () => {
      const result = parseToAst(
        "(SHOW PARAMETERS) WHERE property_path NOT IN ('cairo.root', 'cairo.sql.backup.root') ORDER BY 1",
      )
      expect(result.errors).toHaveLength(0)
    })

    it("should parse (SHOW PARAMETERS) WHERE with ILIKE", () => {
      const result = parseToAst("(SHOW PARAMETERS) WHERE value ILIKE '%tmp%'")
      expect(result.errors).toHaveLength(0)
    })

    it("should round-trip (SHOW PARAMETERS) in toSql", () => {
      const result = parseToAst("(SHOW PARAMETERS) WHERE reloadable = true")
      expect(result.errors).toHaveLength(0)
      const sql = toSql(result.ast[0])
      expect(sql).toContain("(SHOW PARAMETERS)")
      expect(sql).toContain("WHERE")
    })
  })

  describe("Decimal duration literals", () => {
    it("should parse generate_series with decimal durations", () => {
      const result = parseToAst("generate_series(3d, -3d, -1.5d)")
      expect(result.errors).toHaveLength(0)
    })

    it("should parse 1.5d as a duration literal", () => {
      const result = parseToAst("SELECT * FROM trades SAMPLE BY 1.5h")
      expect(result.errors).toHaveLength(0)
    })
  })

  describe("Unicode identifiers", () => {
    it("should parse CREATE VIEW with Japanese identifier", () => {
      const result = parseToAst(
        "CREATE VIEW 日本語ビュー AS (SELECT * FROM trades)",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CreateViewStatement
      expect(stmt.type).toBe("createView")
      expect(stmt.view.parts[0]).toBe("日本語ビュー")
    })

    it("should parse CREATE VIEW with accented Latin identifier", () => {
      const result = parseToAst(
        "CREATE VIEW Részvény_árak AS (SELECT * FROM prices)",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.CreateViewStatement
      expect(stmt.type).toBe("createView")
      expect(stmt.view.parts[0]).toBe("Részvény_árak")
    })

    it("should parse SELECT with Unicode table name", () => {
      const result = parseToAst("SELECT * FROM café")
      expect(result.errors).toHaveLength(0)
    })

    it("should still parse ASCII identifiers", () => {
      const result = parseToAst("SELECT * FROM trades")
      expect(result.errors).toHaveLength(0)
    })
  })

  describe("subquery as function argument", () => {
    it("should parse touch(SELECT ...)", () => {
      const result = parseToAst(
        "SELECT touch(SELECT * FROM x WHERE k IN '1970-01-22')",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast).toHaveLength(1)
    })
  })

  describe("structural pattern coverage", () => {
    // select[from,where,window]
    it("should parse SELECT with WHERE and window function", () => {
      const result = parseToAst(
        "SELECT timestamp, price, LAG(price, 1) OVER () AS prev FROM trades WHERE symbol = 'BTC'",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // select[from,limit]
    it("should parse SELECT with LIMIT", () => {
      const result = parseToAst("SELECT * FROM trades LIMIT 10")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // select[from,groupBy]
    it("should parse SELECT with GROUP BY", () => {
      const result = parseToAst(
        "SELECT symbol, count(*) FROM trades GROUP BY symbol",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // select[from,where,limit]
    it("should parse SELECT with WHERE and LIMIT", () => {
      const result = parseToAst(
        "SELECT * FROM trades WHERE symbol = 'BTC' LIMIT -10",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // select[from,where,sampleBy]
    it("should parse SELECT with WHERE and SAMPLE BY", () => {
      const result = parseToAst(
        "SELECT timestamp, symbol, first(price) AS open, last(price) AS close FROM trades WHERE symbol = 'BTC' SAMPLE BY 1h",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // select[from,with]
    it("should parse SELECT with CTE", () => {
      const result = parseToAst(
        "WITH recent AS (SELECT * FROM trades WHERE timestamp > dateadd('d', -1, now())) SELECT * FROM recent",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // select[from,orderBy]
    it("should parse SELECT with ORDER BY", () => {
      const result = parseToAst(
        "SELECT timestamp, symbol, price FROM trades ORDER BY timestamp",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // select[from,where,latestOn]
    it("should parse SELECT with WHERE and LATEST ON", () => {
      const result = parseToAst(
        "SELECT * FROM trades WHERE timestamp IN '2024-01-01' LATEST ON timestamp PARTITION BY symbol",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // copyTo
    it("should parse COPY TO", () => {
      const result = parseToAst(
        "COPY (SELECT * FROM trades LIMIT 3) TO 'trades_export' WITH FORMAT PARQUET",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("copyTo")
    })

    // select[from,where,limit,window]
    it("should parse SELECT with WHERE, LIMIT and window function", () => {
      const result = parseToAst(
        "SELECT timestamp, lag(timestamp) OVER (ORDER BY timestamp) AS prev FROM trades WHERE symbol = 'BTC' LIMIT 10",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // alterServiceAccount
    it("should parse ALTER SERVICE ACCOUNT", () => {
      const result = parseToAst(
        "ALTER SERVICE ACCOUNT ingest_ilp CREATE TOKEN TYPE REST WITH TTL '3000d' REFRESH",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("alterServiceAccount")
    })

    // select[from,orderBy,with]
    it("should parse SELECT with ORDER BY and CTE", () => {
      const result = parseToAst(
        "WITH totals AS (SELECT symbol, count() AS total FROM trades) SELECT symbol, total FROM totals ORDER BY total DESC",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // createTable[timestamp,partitionBy,asSelect]
    it("should parse CREATE TABLE AS SELECT with TIMESTAMP and PARTITION BY", () => {
      const result = parseToAst(
        "CREATE TABLE trades_copy AS (SELECT * FROM trades WHERE price > 100) TIMESTAMP(timestamp) PARTITION BY DAY",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("createTable")
    })

    // createTable[timestamp,asSelect]
    it("should parse CREATE TABLE AS SELECT with TIMESTAMP", () => {
      const result = parseToAst(
        "CREATE TABLE test AS (SELECT timestamp_sequence('2024-01-01', 100000L) AS ts, rnd_int(1, 100, 0) AS val) TIMESTAMP(ts)",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("createTable")
    })

    // select[from,where,groupBy]
    it("should parse SELECT with WHERE and GROUP BY", () => {
      const result = parseToAst(
        "SELECT symbol, count(*) AS cnt FROM trades WHERE price > 100 GROUP BY symbol",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // insert[select]
    it("should parse INSERT INTO ... SELECT", () => {
      const result = parseToAst(
        "INSERT INTO trades_archive SELECT * FROM trades WHERE timestamp < dateadd('M', -1, now())",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("insert")
    })

    // select[from,groupBy,orderBy,with]
    it("should parse SELECT with GROUP BY, ORDER BY and CTE", () => {
      const result = parseToAst(
        "WITH raw AS (SELECT price, amount FROM trades WHERE symbol = 'BTC') SELECT floor(price) AS bucket, count(*) AS cnt FROM raw GROUP BY bucket ORDER BY bucket",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // copyCancel
    it("should parse COPY CANCEL", () => {
      const result = parseToAst("COPY '12345678' CANCEL")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("copyCancel")
    })

    // select[from,where,orderBy,limit]
    it("should parse SELECT with WHERE, ORDER BY and LIMIT", () => {
      const result = parseToAst(
        "SELECT * FROM trades WHERE symbol = 'BTC' ORDER BY timestamp DESC LIMIT 100",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // select[from,window,with]
    it("should parse SELECT with window function and CTE", () => {
      const result = parseToAst(
        "WITH sampled AS (SELECT timestamp, symbol, price FROM trades SAMPLE BY 1h) SELECT timestamp, symbol, AVG(price) OVER (PARTITION BY symbol ORDER BY timestamp ROWS 5 PRECEDING) AS avg5 FROM sampled",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // update[from,where]
    it("should parse UPDATE with FROM and WHERE", () => {
      const result = parseToAst(
        "UPDATE spreads s SET spread = p.ask - p.bid FROM prices p WHERE s.symbol = p.symbol",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("update")
    })

    // alterGroup
    it("should parse ALTER GROUP", () => {
      const result = parseToAst(
        "ALTER GROUP analysts WITH EXTERNAL ALIAS 'CN=Analysts,OU=Groups,DC=corp,DC=com'",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("alterGroup")
    })

    // select[from,where,groupBy,orderBy]
    it("should parse SELECT with WHERE, GROUP BY and ORDER BY", () => {
      const result = parseToAst(
        "SELECT symbol, count(*) AS cnt FROM trades WHERE price > 50 GROUP BY symbol ORDER BY cnt DESC",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // select[from,where,orderBy,sampleBy]
    it("should parse SELECT with WHERE, ORDER BY and SAMPLE BY", () => {
      const result = parseToAst(
        "SELECT timestamp, count(*) AS cnt FROM trades WHERE symbol = 'BTC' SAMPLE BY 1h ORDER BY cnt DESC",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // select[from,where,limit,sampleBy]
    it("should parse SELECT with WHERE, LIMIT and SAMPLE BY", () => {
      const result = parseToAst(
        "SELECT timestamp, symbol, SUM(amount) AS total FROM trades WHERE timestamp IN '2024-01-01' SAMPLE BY 1m LIMIT 20",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // backup
    it("should parse BACKUP DATABASE", () => {
      const result = parseToAst("BACKUP DATABASE")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("backup")
    })

    it("should parse BACKUP TABLE", () => {
      const result = parseToAst("BACKUP TABLE trades")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("backup")
    })

    // select[from,groupBy,with]
    it("should parse SELECT with GROUP BY and CTE", () => {
      const result = parseToAst(
        "WITH filtered AS (SELECT * FROM trades WHERE price > 0) SELECT symbol, avg(price) AS avg_price FROM filtered GROUP BY symbol",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // select[from,orderBy,limit]
    it("should parse SELECT with ORDER BY and LIMIT", () => {
      const result = parseToAst(
        "SELECT status, progress_percent FROM backups() ORDER BY start_ts DESC LIMIT 1",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // select[from,distinct]
    it("should parse SELECT DISTINCT", () => {
      const result = parseToAst("SELECT DISTINCT symbol FROM trades")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // select[from,where,sampleBy,with]
    it("should parse SELECT with WHERE, SAMPLE BY and CTE", () => {
      const result = parseToAst(
        "WITH moving AS (SELECT timestamp, symbol, price, avg(price) OVER (PARTITION BY symbol ORDER BY timestamp ROWS 10 PRECEDING) AS ma FROM trades) SELECT * FROM moving WHERE symbol = 'BTC' SAMPLE BY 1h",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // select[from,where,groupBy,with]
    it("should parse SELECT with WHERE, GROUP BY and CTE", () => {
      const result = parseToAst(
        "WITH ranked AS (SELECT timestamp, symbol, price, row_number() OVER (PARTITION BY symbol ORDER BY timestamp DESC) AS rn FROM trades) SELECT symbol, price FROM ranked WHERE rn = 1 GROUP BY symbol, price",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // select[from,where,with]
    it("should parse SELECT with WHERE and CTE", () => {
      const result = parseToAst(
        "WITH prev AS (SELECT *, lag(price) OVER (ORDER BY timestamp) AS prev_price FROM trades) SELECT * FROM prev WHERE price > prev_price",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // select[from,where,groupBy,orderBy,with]
    it("should parse SELECT with WHERE, GROUP BY, ORDER BY and CTE", () => {
      const result = parseToAst(
        "WITH prev AS (SELECT *, lag(price) OVER (ORDER BY timestamp) AS prev_price FROM trades) SELECT symbol, count(*) AS cnt FROM prev WHERE price > prev_price GROUP BY symbol ORDER BY cnt DESC",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // select[from,where,orderBy,with]
    it("should parse SELECT with WHERE, ORDER BY and CTE", () => {
      const result = parseToAst(
        "WITH daily AS (SELECT timestamp, first(price) AS open, last(price) AS close FROM trades SAMPLE BY 1d) SELECT * FROM daily WHERE close > open ORDER BY timestamp",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // select[from,limit,with]
    it("should parse SELECT with LIMIT and CTE", () => {
      const result = parseToAst(
        "WITH stats AS (SELECT timestamp, price, AVG(price) OVER (ORDER BY timestamp ROWS 5 PRECEDING) AS ma FROM trades) SELECT * FROM stats LIMIT 100",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // select[from,orderBy,window,with]
    it("should parse SELECT with ORDER BY, window function and CTE", () => {
      const result = parseToAst(
        "WITH ohlc AS (SELECT timestamp, first(price) AS open, max(price) AS high, min(price) AS low, last(price) AS close FROM trades SAMPLE BY 1d) SELECT timestamp, close, AVG(close) OVER (ORDER BY timestamp ROWS 20 PRECEDING) AS sma20 FROM ohlc ORDER BY timestamp",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // select[from,where,distinct]
    it("should parse SELECT DISTINCT with WHERE", () => {
      const result = parseToAst(
        "SELECT DISTINCT symbol, count() FROM trades WHERE price > 3",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })
  })

  describe("railroad/syntax doc coverage", () => {
    // ALTER TABLE sub-operations
    it("should parse ALTER TABLE ATTACH PARTITION LIST", () => {
      const result = parseToAst(
        "ALTER TABLE trades ATTACH PARTITION LIST '2023-01-01', '2023-01-02'",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("alterTable")
    })

    it("should parse ALTER TABLE DETACH PARTITION LIST", () => {
      const result = parseToAst(
        "ALTER TABLE trades DETACH PARTITION LIST '2023-01-01'",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("alterTable")
    })

    it("should parse ALTER TABLE DETACH PARTITION WHERE", () => {
      const result = parseToAst(
        "ALTER TABLE trades DETACH PARTITION WHERE ts > '2023-01-01'",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("alterTable")
    })

    it("should parse ALTER TABLE SET PARAM maxUncommittedRows", () => {
      const result = parseToAst(
        "ALTER TABLE trades SET PARAM maxUncommittedRows = 10000",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("alterTable")
    })

    it("should parse ALTER TABLE SET TYPE WAL", () => {
      const result = parseToAst("ALTER TABLE trades SET TYPE WAL")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("alterTable")
    })

    it("should parse ALTER TABLE SET TYPE BYPASS WAL", () => {
      const result = parseToAst("ALTER TABLE trades SET TYPE BYPASS WAL")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("alterTable")
    })

    it("should parse ALTER TABLE DEDUP ENABLE UPSERT KEYS", () => {
      const result = parseToAst(
        "ALTER TABLE trades DEDUP ENABLE UPSERT KEYS(ts, symbol)",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("alterTable")
    })

    it("should parse ALTER TABLE DEDUP DISABLE", () => {
      const result = parseToAst("ALTER TABLE trades DEDUP DISABLE")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("alterTable")
    })

    it("should parse ALTER TABLE RESUME WAL", () => {
      const result = parseToAst("ALTER TABLE trades RESUME WAL")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("alterTable")
    })

    it("should parse ALTER TABLE RESUME WAL FROM TXN", () => {
      const result = parseToAst("ALTER TABLE trades RESUME WAL FROM TXN 123")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("alterTable")
    })

    it("should parse ALTER TABLE ALTER COLUMN NOCACHE", () => {
      const result = parseToAst(
        "ALTER TABLE trades ALTER COLUMN symbol NOCACHE",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("alterTable")
    })

    it("should parse ALTER TABLE ALTER COLUMN CACHE", () => {
      const result = parseToAst("ALTER TABLE trades ALTER COLUMN symbol CACHE")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("alterTable")
    })

    // INSERT extensions
    it("should parse INSERT BATCH", () => {
      const result = parseToAst(
        "INSERT BATCH 100 INTO trades VALUES (1, 'BTC', 50000)",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("insert")
    })

    it("should parse INSERT ATOMIC", () => {
      const result = parseToAst(
        "INSERT ATOMIC INTO trades VALUES (1, 'BTC', 50000)",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("insert")
    })

    it("should parse CREATE BATCH TABLE", () => {
      const result = parseToAst(
        "CREATE BATCH 4096 TABLE new_trades AS (SELECT * FROM trades) TIMESTAMP(ts)",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("createTable")
    })

    it("should parse WITH ... INSERT INTO ... SELECT (CTE insert)", () => {
      const result = parseToAst(
        "WITH cte AS (SELECT * FROM trades WHERE price > 100) INSERT INTO archive SELECT * FROM cte",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("insert")
    })

    // COPY FROM with options
    it("should parse COPY FROM with options", () => {
      const result = parseToAst(
        "COPY weather FROM '/tmp/weather.csv' WITH HEADER true TIMESTAMP ts FORMAT csv PARTITION BY DAY ON ERROR SKIP_ROW",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("copyFrom")
    })

    it("should round-trip COPY FROM with PARTITION BY", () => {
      const sql = "COPY weather FROM '/tmp/weather.csv' WITH PARTITION BY DAY"
      const { ast, errors } = parseToAst(sql)
      expect(errors).toHaveLength(0)
      const output = toSql(ast)
      expect(output).toContain("PARTITION BY DAY")
    })

    // BACKUP ABORT
    it("should parse BACKUP ABORT", () => {
      const result = parseToAst("BACKUP ABORT")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("backup")
    })

    // GRANT with options
    it("should parse GRANT WITH GRANT OPTION", () => {
      const result = parseToAst(
        "GRANT SELECT ON trades TO analyst WITH GRANT OPTION",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("grant")
    })

    it("should parse GRANT WITH VERIFICATION", () => {
      const result = parseToAst(
        "GRANT SELECT ON trades TO analyst WITH VERIFICATION",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("grant")
    })

    // LIMIT with two arguments
    it("should parse LIMIT with two arguments", () => {
      const result = parseToAst("SELECT * FROM trades LIMIT 5, 10")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // Window function extensions
    it("should parse CUMULATIVE window frame", () => {
      const result = parseToAst(
        "SELECT sum(amount) OVER (ORDER BY ts CUMULATIVE) AS running_total FROM trades",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    it("should parse EXCLUDE CURRENT ROW", () => {
      const result = parseToAst(
        "SELECT sum(price) OVER (ORDER BY ts ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW EXCLUDE CURRENT ROW) FROM trades",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    it("should parse IGNORE NULLS in window function", () => {
      const result = parseToAst(
        "SELECT first_value(price) IGNORE NULLS OVER (ORDER BY ts) FROM trades",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // WINDOW JOIN extensions
    it("should parse WINDOW JOIN with EXCLUDE PREVAILING", () => {
      const result = parseToAst(
        "SELECT * FROM trades t WINDOW JOIN prices p ON (t.sym = p.sym) RANGE BETWEEN 1 minute PRECEDING AND 1 minute FOLLOWING EXCLUDE PREVAILING",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    it("should parse WINDOW JOIN with INCLUDE PREVAILING", () => {
      const result = parseToAst(
        "SELECT * FROM trades t WINDOW JOIN prices p ON (t.sym = p.sym) RANGE BETWEEN 1 minute PRECEDING AND 1 minute FOLLOWING INCLUDE PREVAILING",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("select")
    })

    // Gap fix: CURRENT ROW in WINDOW JOIN RANGE BETWEEN
    it("should parse WINDOW JOIN RANGE BETWEEN with CURRENT ROW as upper bound", () => {
      const result = parseToAst(
        "SELECT a.ts, avg(b.val) FROM t1 a WINDOW JOIN t2 b ON a.sym = b.sym RANGE BETWEEN 1 HOURS PRECEDING AND CURRENT ROW",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      expect(stmt.type).toBe("select")
      if (stmt.type === "select") {
        const join = stmt.from?.[0].joins?.[0]
        expect(join?.joinType).toBe("window")
        expect(join?.range).toBeDefined()
        expect(join?.range?.start.boundType).toBe("duration")
        expect(join?.range?.start.direction).toBe("preceding")
        expect(join?.range?.end.boundType).toBe("currentRow")
        expect(join?.range?.end.direction).toBeUndefined()
      }
    })

    it("should parse WINDOW JOIN RANGE BETWEEN with CURRENT ROW as lower bound", () => {
      const result = parseToAst(
        "SELECT a.ts, avg(b.val) FROM t1 a WINDOW JOIN t2 b ON a.sym = b.sym RANGE BETWEEN CURRENT ROW AND 1 HOURS FOLLOWING",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        const join = stmt.from?.[0].joins?.[0]
        expect(join?.range?.start.boundType).toBe("currentRow")
        expect(join?.range?.start.direction).toBeUndefined()
        expect(join?.range?.end.boundType).toBe("duration")
        expect(join?.range?.end.direction).toBe("following")
      }
    })

    it("should parse WINDOW JOIN CURRENT ROW with EXCLUDE PREVAILING", () => {
      const result = parseToAst(
        "SELECT a.ts, sum(b.val) FROM t1 a WINDOW JOIN t2 b ON a.sym = b.sym RANGE BETWEEN 1 HOURS PRECEDING AND CURRENT ROW EXCLUDE PREVAILING",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        const join = stmt.from?.[0].joins?.[0]
        expect(join?.range?.end.boundType).toBe("currentRow")
        expect(join?.prevailing).toBe("exclude")
      }
    })

    it("should roundtrip WINDOW JOIN with CURRENT ROW", () => {
      const sql =
        "SELECT a.ts, avg(b.val) FROM t1 a WINDOW JOIN t2 b ON a.sym = b.sym RANGE BETWEEN 1 HOURS PRECEDING AND CURRENT ROW"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      const regenerated = toSql(result.ast[0])
      const reparsed = parseToAst(regenerated)
      expect(reparsed.errors).toHaveLength(0)
    })

    // Gap fix: ms time unit in o3MaxLag
    it("should parse INSERT BATCH with o3MaxLag ms unit", () => {
      const result = parseToAst(
        "INSERT BATCH 10000 o3MaxLag 500ms INTO t SELECT * FROM other",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      expect(stmt.type).toBe("insert")
      if (stmt.type === "insert") {
        expect(stmt.batch?.size).toBe(10000)
        expect(stmt.batch?.o3MaxLag).toBe("500ms")
      }
    })

    it("should parse CREATE BATCH with o3MaxLag ms unit", () => {
      const result = parseToAst(
        "CREATE BATCH 1000 o3MaxLag 250ms TABLE t AS (SELECT * FROM other)",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      expect(stmt.type).toBe("createTable")
      if (stmt.type === "createTable") {
        expect(stmt.batch?.size).toBe(1000)
        expect(stmt.batch?.o3MaxLag).toBe("250ms")
      }
    })

    it("should parse ms duration literal in SAMPLE BY", () => {
      const result = parseToAst("SELECT avg(price) FROM trades SAMPLE BY 500ms")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        expect(stmt.sampleBy?.duration).toBe("500ms")
      }
    })

    // Materialized View operations
    it("should parse REFRESH MATERIALIZED VIEW RANGE", () => {
      const result = parseToAst(
        "REFRESH MATERIALIZED VIEW mv RANGE FROM '2024-01-01' TO '2024-02-01'",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("refreshMaterializedView")
    })

    it("should parse ALTER MATERIALIZED VIEW SET REFRESH EVERY", () => {
      const result = parseToAst(
        "ALTER MATERIALIZED VIEW mv SET REFRESH EVERY 1h",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("alterMaterializedView")
    })

    it("should parse ALTER MATERIALIZED VIEW SET REFRESH LIMIT", () => {
      const result = parseToAst(
        "ALTER MATERIALIZED VIEW mv SET REFRESH LIMIT 30 DAYS",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("alterMaterializedView")
    })

    it("should parse ALTER MATERIALIZED VIEW ALTER COLUMN DROP INDEX", () => {
      const result = parseToAst(
        "ALTER MATERIALIZED VIEW mv ALTER COLUMN sym DROP INDEX",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("alterMaterializedView")
    })

    it("should parse ALTER MATERIALIZED VIEW RESUME WAL", () => {
      const result = parseToAst("ALTER MATERIALIZED VIEW mv RESUME WAL")
      expect(result.errors).toHaveLength(0)
      expect(result.ast[0].type).toBe("alterMaterializedView")
    })

    // COMPILE VIEW
    it("should parse COMPILE VIEW", () => {
      const result = parseToAst("COMPILE VIEW my_view")
      expect(result.errors).toHaveLength(0)
    })
  })

  // ===========================================================================
  // Strengthened coverage: admin statements, edge cases (from REVIEW.md)
  // ===========================================================================

  describe("VACUUM TABLE — strengthened assertions", () => {
    it("should parse VACUUM TABLE with full AST verification", () => {
      const result = parseToAst("VACUUM TABLE trades")
      expect(result.errors).toHaveLength(0)
      expect(result.ast).toHaveLength(1)
      const stmt = result.ast[0] as AST.VacuumTableStatement
      expect(stmt.type).toBe("vacuumTable")
      expect(stmt.table).toBeDefined()
      expect(stmt.table.type).toBe("qualifiedName")
      expect(stmt.table.parts).toEqual(["trades"])
    })

    it("should round-trip VACUUM TABLE", () => {
      const result = parseToAst("VACUUM TABLE trades")
      expect(result.errors).toHaveLength(0)
      const sql = toSql(result.ast[0])
      expect(sql).toBe("VACUUM TABLE trades")
      const result2 = parseToAst(sql)
      expect(result2.errors).toHaveLength(0)
      expect(result2.ast[0].type).toBe("vacuumTable")
    })

    it("should parse VACUUM TABLE with quoted table name", () => {
      const result = parseToAst('VACUUM TABLE "my-table"')
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.VacuumTableStatement
      expect(stmt.type).toBe("vacuumTable")
      expect(stmt.table.parts).toEqual(["my-table"])
    })
  })

  describe("CHECKPOINT — strengthened assertions", () => {
    it("should parse CHECKPOINT CREATE with full AST", () => {
      const result = parseToAst("CHECKPOINT CREATE")
      expect(result.errors).toHaveLength(0)
      expect(result.ast).toHaveLength(1)
      const stmt = result.ast[0] as AST.CheckpointStatement
      expect(stmt.type).toBe("checkpoint")
      expect(stmt.action).toBe("create")
    })

    it("should parse CHECKPOINT RELEASE with full AST", () => {
      const result = parseToAst("CHECKPOINT RELEASE")
      expect(result.errors).toHaveLength(0)
      expect(result.ast).toHaveLength(1)
      const stmt = result.ast[0] as AST.CheckpointStatement
      expect(stmt.type).toBe("checkpoint")
      expect(stmt.action).toBe("release")
    })

    it("should round-trip CHECKPOINT CREATE", () => {
      const result = parseToAst("CHECKPOINT CREATE")
      expect(result.errors).toHaveLength(0)
      const sql = toSql(result.ast[0])
      expect(sql).toBe("CHECKPOINT CREATE")
      const result2 = parseToAst(sql)
      expect(result2.errors).toHaveLength(0)
      expect((result2.ast[0] as AST.CheckpointStatement).action).toBe("create")
    })

    it("should round-trip CHECKPOINT RELEASE", () => {
      const result = parseToAst("CHECKPOINT RELEASE")
      expect(result.errors).toHaveLength(0)
      const sql = toSql(result.ast[0])
      expect(sql).toBe("CHECKPOINT RELEASE")
      const result2 = parseToAst(sql)
      expect(result2.errors).toHaveLength(0)
      expect((result2.ast[0] as AST.CheckpointStatement).action).toBe("release")
    })
  })

  describe("SNAPSHOT — strengthened assertions", () => {
    it("should parse SNAPSHOT PREPARE with full AST", () => {
      const result = parseToAst("SNAPSHOT PREPARE")
      expect(result.errors).toHaveLength(0)
      expect(result.ast).toHaveLength(1)
      const stmt = result.ast[0] as AST.SnapshotStatement
      expect(stmt.type).toBe("snapshot")
      expect(stmt.action).toBe("prepare")
    })

    it("should parse SNAPSHOT COMPLETE with full AST", () => {
      const result = parseToAst("SNAPSHOT COMPLETE")
      expect(result.errors).toHaveLength(0)
      expect(result.ast).toHaveLength(1)
      const stmt = result.ast[0] as AST.SnapshotStatement
      expect(stmt.type).toBe("snapshot")
      expect(stmt.action).toBe("complete")
    })

    it("should round-trip SNAPSHOT PREPARE", () => {
      const result = parseToAst("SNAPSHOT PREPARE")
      expect(result.errors).toHaveLength(0)
      const sql = toSql(result.ast[0])
      expect(sql).toBe("SNAPSHOT PREPARE")
      const result2 = parseToAst(sql)
      expect(result2.errors).toHaveLength(0)
      expect((result2.ast[0] as AST.SnapshotStatement).action).toBe("prepare")
    })

    it("should round-trip SNAPSHOT COMPLETE", () => {
      const result = parseToAst("SNAPSHOT COMPLETE")
      expect(result.errors).toHaveLength(0)
      const sql = toSql(result.ast[0])
      expect(sql).toBe("SNAPSHOT COMPLETE")
      const result2 = parseToAst(sql)
      expect(result2.errors).toHaveLength(0)
      expect((result2.ast[0] as AST.SnapshotStatement).action).toBe("complete")
    })
  })

  describe("ASSUME/EXIT SERVICE ACCOUNT — strengthened assertions", () => {
    it("should parse ASSUME SERVICE ACCOUNT with full AST", () => {
      const result = parseToAst("ASSUME SERVICE ACCOUNT ilp_ingestion")
      expect(result.errors).toHaveLength(0)
      expect(result.ast).toHaveLength(1)
      const stmt = result.ast[0] as AST.AssumeServiceAccountStatement
      expect(stmt.type).toBe("assumeServiceAccount")
      expect(stmt.account).toBeDefined()
      expect(stmt.account.type).toBe("qualifiedName")
      expect(stmt.account.parts).toEqual(["ilp_ingestion"])
    })

    it("should parse EXIT SERVICE ACCOUNT with full AST", () => {
      const result = parseToAst("EXIT SERVICE ACCOUNT audit")
      expect(result.errors).toHaveLength(0)
      expect(result.ast).toHaveLength(1)
      const stmt = result.ast[0] as AST.ExitServiceAccountStatement
      expect(stmt.type).toBe("exitServiceAccount")
      expect(stmt.account).toBeDefined()
      expect(stmt.account!.type).toBe("qualifiedName")
      expect(stmt.account!.parts).toEqual(["audit"])
    })

    it("should round-trip ASSUME SERVICE ACCOUNT", () => {
      const result = parseToAst("ASSUME SERVICE ACCOUNT ilp_ingestion")
      expect(result.errors).toHaveLength(0)
      const sql = toSql(result.ast[0])
      expect(sql).toBe("ASSUME SERVICE ACCOUNT ilp_ingestion")
      const result2 = parseToAst(sql)
      expect(result2.errors).toHaveLength(0)
      const stmt2 = result2.ast[0] as AST.AssumeServiceAccountStatement
      expect(stmt2.account.parts).toEqual(["ilp_ingestion"])
    })

    it("should round-trip EXIT SERVICE ACCOUNT", () => {
      const result = parseToAst("EXIT SERVICE ACCOUNT audit")
      expect(result.errors).toHaveLength(0)
      const sql = toSql(result.ast[0])
      expect(sql).toBe("EXIT SERVICE ACCOUNT audit")
      const result2 = parseToAst(sql)
      expect(result2.errors).toHaveLength(0)
      const stmt2 = result2.ast[0] as AST.ExitServiceAccountStatement
      expect(stmt2.account!.parts).toEqual(["audit"])
    })

    it("should parse EXIT SERVICE ACCOUNT without account name", () => {
      const result = parseToAst("EXIT SERVICE ACCOUNT")
      expect(result.errors).toHaveLength(0)
      expect(result.ast).toHaveLength(1)
      const stmt = result.ast[0] as AST.ExitServiceAccountStatement
      expect(stmt.type).toBe("exitServiceAccount")
      expect(stmt.account).toBeUndefined()
    })

    it("should round-trip EXIT SERVICE ACCOUNT without account name", () => {
      const result = parseToAst("EXIT SERVICE ACCOUNT")
      expect(result.errors).toHaveLength(0)
      const sql = toSql(result.ast[0])
      expect(sql).toBe("EXIT SERVICE ACCOUNT")
      const result2 = parseToAst(sql)
      expect(result2.errors).toHaveLength(0)
      const stmt2 = result2.ast[0] as AST.ExitServiceAccountStatement
      expect(stmt2.account).toBeUndefined()
    })
  })

  describe("ADD/REMOVE USER — strengthened assertions", () => {
    it("should parse ADD USER with single group and full AST", () => {
      const result = parseToAst("ADD USER alice TO admins")
      expect(result.errors).toHaveLength(0)
      expect(result.ast).toHaveLength(1)
      const stmt = result.ast[0] as AST.AddUserStatement
      expect(stmt.type).toBe("addUser")
      expect(stmt.user).toBeDefined()
      expect(stmt.user.type).toBe("qualifiedName")
      expect(stmt.user.parts).toEqual(["alice"])
      expect(stmt.groups).toHaveLength(1)
      expect(stmt.groups[0].parts).toEqual(["admins"])
    })

    // From QuestDB docs: ADD USER john to management, audit
    it("should parse ADD USER to multiple groups", () => {
      const result = parseToAst("ADD USER john TO management, audit")
      expect(result.errors).toHaveLength(0)
      expect(result.ast).toHaveLength(1)
      const stmt = result.ast[0] as AST.AddUserStatement
      expect(stmt.type).toBe("addUser")
      expect(stmt.user.parts).toEqual(["john"])
      expect(stmt.groups).toHaveLength(2)
      expect(stmt.groups[0].parts).toEqual(["management"])
      expect(stmt.groups[1].parts).toEqual(["audit"])
    })

    it("should parse REMOVE USER with single group and full AST", () => {
      const result = parseToAst("REMOVE USER alice FROM admins")
      expect(result.errors).toHaveLength(0)
      expect(result.ast).toHaveLength(1)
      const stmt = result.ast[0] as AST.RemoveUserStatement
      expect(stmt.type).toBe("removeUser")
      expect(stmt.user).toBeDefined()
      expect(stmt.user.type).toBe("qualifiedName")
      expect(stmt.user.parts).toEqual(["alice"])
      expect(stmt.groups).toHaveLength(1)
      expect(stmt.groups[0].parts).toEqual(["admins"])
    })

    // From QuestDB docs: REMOVE USER john from management, audit
    it("should parse REMOVE USER from multiple groups", () => {
      const result = parseToAst("REMOVE USER john FROM management, audit")
      expect(result.errors).toHaveLength(0)
      expect(result.ast).toHaveLength(1)
      const stmt = result.ast[0] as AST.RemoveUserStatement
      expect(stmt.type).toBe("removeUser")
      expect(stmt.user.parts).toEqual(["john"])
      expect(stmt.groups).toHaveLength(2)
      expect(stmt.groups[0].parts).toEqual(["management"])
      expect(stmt.groups[1].parts).toEqual(["audit"])
    })

    it("should round-trip ADD USER to multiple groups", () => {
      const result = parseToAst("ADD USER john TO management, audit")
      expect(result.errors).toHaveLength(0)
      const sql = toSql(result.ast[0])
      expect(sql).toBe("ADD USER john TO management, audit")
      const result2 = parseToAst(sql)
      expect(result2.errors).toHaveLength(0)
      const stmt2 = result2.ast[0] as AST.AddUserStatement
      expect(stmt2.groups).toHaveLength(2)
    })

    it("should round-trip REMOVE USER from multiple groups", () => {
      const result = parseToAst("REMOVE USER john FROM management, audit")
      expect(result.errors).toHaveLength(0)
      const sql = toSql(result.ast[0])
      expect(sql).toBe("REMOVE USER john FROM management, audit")
      const result2 = parseToAst(sql)
      expect(result2.errors).toHaveLength(0)
      const stmt2 = result2.ast[0] as AST.RemoveUserStatement
      expect(stmt2.groups).toHaveLength(2)
    })
  })

  // ===========================================================================
  // Missing edge cases (from REVIEW.md)
  // ===========================================================================

  describe("Array slicing", () => {
    // From QuestDB docs: SELECT arr[1:3] slice FROM tango
    it("should parse array slice with start:end", () => {
      const result = parseToAst("SELECT arr[1:3] FROM t")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const col = stmt.columns[0] as AST.ExpressionSelectItem
      const access = col.expression as AST.ArrayAccessExpression
      expect(access.type).toBe("arrayAccess")
      expect(access.subscripts).toHaveLength(1)
      const slice = access.subscripts[0] as AST.ArraySlice
      expect(slice.type).toBe("arraySlice")
      expect(slice.start).toBeDefined()
      expect(slice.end).toBeDefined()
    })

    // From QuestDB docs: SELECT arr[2:] slice FROM tango
    it("should parse array slice with open-ended upper bound", () => {
      const result = parseToAst("SELECT arr[2:] FROM t")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const col = stmt.columns[0] as AST.ExpressionSelectItem
      const access = col.expression as AST.ArrayAccessExpression
      expect(access.type).toBe("arrayAccess")
      expect(access.subscripts).toHaveLength(1)
      const slice = access.subscripts[0] as AST.ArraySlice
      expect(slice.type).toBe("arraySlice")
      expect(slice.start).toBeDefined()
      expect(slice.end).toBeUndefined()
    })

    // From QuestDB docs: SELECT arr[2:3, 3:4] slice FROM tango
    // Multi-dimension subscripts produce nested arrayAccess nodes
    it("should parse multi-dimension array slice", () => {
      const result = parseToAst("SELECT arr[2:3, 3:4] FROM t")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const col = stmt.columns[0] as AST.ExpressionSelectItem
      // Single arrayAccess with both subscripts (nd-array access)
      const access = col.expression as AST.ArrayAccessExpression
      expect(access.type).toBe("arrayAccess")
      expect(access.subscripts).toHaveLength(2)
      expect(access.subscripts[0].type).toBe("arraySlice")
      expect(access.subscripts[1].type).toBe("arraySlice")
      expect((access.array as AST.ColumnRef).type).toBe("column")
    })

    // From QuestDB docs: SELECT arr[1, 2:4] subarr FROM tango
    // Single bracket pair with mixed subscripts (nd-array access)
    it("should parse mixed index and slice access", () => {
      const result = parseToAst("SELECT arr[1, 2:4] FROM t")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const col = stmt.columns[0] as AST.ExpressionSelectItem
      const access = col.expression as AST.ArrayAccessExpression
      expect(access.type).toBe("arrayAccess")
      expect(access.subscripts).toHaveLength(2)
      expect(access.subscripts[0].type).not.toBe("arraySlice") // index
      expect(access.subscripts[1].type).toBe("arraySlice") // slice
      expect((access.array as AST.ColumnRef).type).toBe("column")
    })

    // From QuestDB docs: SELECT arr[1:, 3, 2] subarr FROM tango
    // Single bracket pair with 3 subscripts (nd-array access)
    it("should parse mixed slice and index access", () => {
      const result = parseToAst("SELECT arr[1:, 3, 2] FROM t")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const col = stmt.columns[0] as AST.ExpressionSelectItem
      const access = col.expression as AST.ArrayAccessExpression
      expect(access.type).toBe("arrayAccess")
      expect(access.subscripts).toHaveLength(3)
      // First subscript [1:] — open-ended slice
      const slice = access.subscripts[0] as AST.ArraySlice
      expect(slice.type).toBe("arraySlice")
      expect(slice.start).toBeDefined()
      expect(slice.end).toBeUndefined()
      // Second and third subscripts are simple indexes
      expect(access.subscripts[1].type).not.toBe("arraySlice")
      expect(access.subscripts[2].type).not.toBe("arraySlice")
      expect((access.array as AST.ColumnRef).type).toBe("column")
    })

    // From QuestDB docs: SELECT arr[1, 3, 2] elem FROM tango
    // Single bracket pair with 3 subscripts (nd-array access)
    it("should parse multi-dimension element access", () => {
      const result = parseToAst("SELECT arr[1, 3, 2] FROM t")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const col = stmt.columns[0] as AST.ExpressionSelectItem
      const access = col.expression as AST.ArrayAccessExpression
      expect(access.type).toBe("arrayAccess")
      expect(access.subscripts).toHaveLength(3)
      expect(access.subscripts[0].type).not.toBe("arraySlice")
      expect(access.subscripts[1].type).not.toBe("arraySlice")
      expect(access.subscripts[2].type).not.toBe("arraySlice")
      expect((access.array as AST.ColumnRef).type).toBe("column")
    })

    it("should produce nested arrayAccess for chained brackets arr[1][2]", () => {
      const result = parseToAst("SELECT arr[1][2] FROM t")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const col = stmt.columns[0] as AST.ExpressionSelectItem
      // Outer: [2]
      const outer = col.expression as AST.ArrayAccessExpression
      expect(outer.type).toBe("arrayAccess")
      expect(outer.subscripts).toHaveLength(1)
      // Inner: [1]
      const inner = outer.array as AST.ArrayAccessExpression
      expect(inner.type).toBe("arrayAccess")
      expect(inner.subscripts).toHaveLength(1)
      expect((inner.array as AST.ColumnRef).type).toBe("column")
    })

    it("should round-trip nd-array access via toSql", () => {
      const result = parseToAst("SELECT arr[1, 2] FROM t")
      expect(result.errors).toHaveLength(0)
      const sql = toSql(result.ast[0])
      expect(sql).toContain("arr[1, 2]")
    })
  })

  describe("IN expression", () => {
    // From QuestDB docs: SELECT * FROM users WHERE name in('Tim', 'Tom')
    it("should parse IN with parenthesized string list", () => {
      const result = parseToAst(
        "SELECT * FROM users WHERE name IN ('Tim', 'Tom')",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.where).toBeDefined()
      const inExpr = stmt.where as AST.InExpression
      expect(inExpr.type).toBe("in")
      expect(inExpr.not).toBeFalsy()
      expect(inExpr.parenthesized).toBe(true)
      expect(inExpr.values).toHaveLength(2)
      expect(inExpr.expression.type).toBe("column")
    })

    // From QuestDB docs: SELECT * FROM users WHERE NOT name in('Tim', 'Tom')
    it("should parse NOT IN with parenthesized list", () => {
      const result = parseToAst(
        "SELECT * FROM users WHERE name NOT IN ('Tim', 'Tom')",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const inExpr = stmt.where as AST.InExpression
      expect(inExpr.type).toBe("in")
      expect(inExpr.not).toBe(true)
      expect(inExpr.parenthesized).toBe(true)
      expect(inExpr.values).toHaveLength(2)
    })

    // From QuestDB docs: timestamp IN examples
    it("should parse IN with timestamp string values", () => {
      const result = parseToAst(
        "SELECT * FROM scores WHERE ts IN ('2018-01-01', '2018-01-01T12:00', '2018-01-02')",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const inExpr = stmt.where as AST.InExpression
      expect(inExpr.type).toBe("in")
      expect(inExpr.values).toHaveLength(3)
      expect(inExpr.parenthesized).toBe(true)
    })

    // QuestDB timestamp IN with single string (no parens)
    it("should parse IN with single unparenthesized string", () => {
      const result = parseToAst(
        "SELECT * FROM trades WHERE timestamp IN '2024-01-01'",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const inExpr = stmt.where as AST.InExpression
      expect(inExpr.type).toBe("in")
      expect(inExpr.values).toHaveLength(1)
    })

    it("should parse NOT IN with single unparenthesized string", () => {
      const result = parseToAst(
        "SELECT * FROM trades WHERE timestamp NOT IN '2024-01-01'",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const inExpr = stmt.where as AST.InExpression
      expect(inExpr.type).toBe("in")
      expect(inExpr.not).toBe(true)
    })

    it("should parse IN with numeric values", () => {
      const result = parseToAst("SELECT * FROM trades WHERE id IN (1, 2, 3)")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const inExpr = stmt.where as AST.InExpression
      expect(inExpr.type).toBe("in")
      expect(inExpr.parenthesized).toBe(true)
      expect(inExpr.values).toHaveLength(3)
    })

    it("should round-trip IN expression", () => {
      const result = parseToAst(
        "SELECT * FROM users WHERE name IN ('Tim', 'Tom')",
      )
      expect(result.errors).toHaveLength(0)
      const sql = toSql(result.ast[0])
      const result2 = parseToAst(sql)
      expect(result2.errors).toHaveLength(0)
      const inExpr = (result2.ast[0] as AST.SelectStatement)
        .where as AST.InExpression
      expect(inExpr.type).toBe("in")
      expect(inExpr.values).toHaveLength(2)
    })
  })

  describe("Multiple CTEs", () => {
    // From QuestDB docs: WITH first_10_users AS (...), first_5_users AS (...) SELECT ...
    it("should parse multiple CTE definitions", () => {
      const result = parseToAst(
        "WITH first_10_users AS (SELECT * FROM users LIMIT 10), first_5_users AS (SELECT * FROM first_10_users LIMIT 5) SELECT user_name FROM first_5_users",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast).toHaveLength(1)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.type).toBe("select")
      expect(stmt.with).toBeDefined()
      expect(stmt.with).toHaveLength(2)
      expect(stmt.with![0].type).toBe("cte")
      expect(stmt.with![0].name).toBe("first_10_users")
      expect(stmt.with![0].query.type).toBe("select")
      expect(stmt.with![1].type).toBe("cte")
      expect(stmt.with![1].name).toBe("first_5_users")
      expect(stmt.with![1].query.type).toBe("select")
    })

    // From QuestDB docs: CTE with CROSS JOIN
    it("should parse CTE used with CROSS JOIN", () => {
      const result = parseToAst(
        "WITH avg_price AS (SELECT avg(price) average FROM trades) SELECT timestamp, trades.price > avg_price.average above_average FROM trades CROSS JOIN avg_price",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.with).toHaveLength(1)
      expect(stmt.with![0].name).toBe("avg_price")
      expect(stmt.from?.[0].joins).toHaveLength(1)
      expect(stmt.from?.[0].joins?.[0].joinType).toBe("cross")
    })

    // From QuestDB docs: INSERT with CTE
    it("should parse INSERT with CTE", () => {
      const result = parseToAst(
        "WITH up AS (SELECT symbol, spread, ts FROM temp_spreads WHERE timestamp BETWEEN '2022-01-02' AND '2022-01-03') INSERT INTO spreads SELECT * FROM up",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.InsertStatement
      expect(stmt.type).toBe("insert")
      expect(stmt.with).toBeDefined()
      expect(stmt.with).toHaveLength(1)
      expect(stmt.with![0].name).toBe("up")
      expect(stmt.table.parts).toEqual(["spreads"])
    })

    // From QuestDB docs: UPDATE with CTE
    it("should parse UPDATE with CTE", () => {
      const result = parseToAst(
        "WITH up AS (SELECT symbol, spread, ts FROM temp_spreads WHERE timestamp BETWEEN '2022-01-02' AND '2022-01-03') UPDATE spreads s SET spread = up.spread FROM up WHERE up.ts = s.ts AND s.symbol = up.symbol",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.UpdateStatement
      expect(stmt.type).toBe("update")
      expect(stmt.with).toBeDefined()
      expect(stmt.with).toHaveLength(1)
      expect(stmt.with![0].name).toBe("up")
      expect(stmt.set).toHaveLength(1)
      expect(stmt.set[0].column).toBe("spread")
      expect(stmt.from).toBeDefined()
      expect(stmt.where).toBeDefined()
    })

    it("should round-trip multiple CTEs", () => {
      const query =
        "WITH a AS (SELECT 1 x FROM t), b AS (SELECT 2 y FROM t) SELECT * FROM b"
      const result = parseToAst(query)
      expect(result.errors).toHaveLength(0)
      const sql = toSql(result.ast[0])
      const result2 = parseToAst(sql)
      expect(result2.errors).toHaveLength(0)
      const stmt2 = result2.ast[0] as AST.SelectStatement
      expect(stmt2.with).toHaveLength(2)
      expect(stmt2.with![0].name).toBe("a")
      expect(stmt2.with![1].name).toBe("b")
    })

    it("should parse three comma-separated CTEs", () => {
      const result = parseToAst(
        "WITH a AS (SELECT 1), b AS (SELECT 2), c AS (SELECT 3) SELECT * FROM c",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.with).toHaveLength(3)
      expect(stmt.with![0].name).toBe("a")
      expect(stmt.with![1].name).toBe("b")
      expect(stmt.with![2].name).toBe("c")
    })

    it("should parse DECLARE before WITH at statement level", () => {
      const result = parseToAst(
        "DECLARE @y := 10 WITH x AS (SELECT @y) SELECT * FROM x",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.declare).toBeDefined()
      expect(stmt.declare?.assignments[0].name).toBe("y")
      expect(stmt.with).toHaveLength(1)
      expect(stmt.with![0].name).toBe("x")
    })

    it("should parse DECLARE inside CTE subquery", () => {
      const result = parseToAst(
        "WITH x AS (DECLARE @y := 10 SELECT @y) SELECT * FROM x",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.with).toHaveLength(1)
      const cteQuery = stmt.with![0].query
      expect(cteQuery.declare).toBeDefined()
      expect(cteQuery.declare?.assignments[0].name).toBe("y")
    })

    it("should fail to parse DECLARE after WITH clause", () => {
      const result = parseToAst(
        "WITH x AS (SELECT 1) DECLARE @y := 10 SELECT * FROM x",
      )
      expect(result.errors.length).toBeGreaterThan(0)
    })

    it("should fail to parse chained WITH keywords instead of comma", () => {
      const result = parseToAst(
        "WITH x AS (SELECT 1) WITH y AS (SELECT 2) SELECT * FROM y",
      )
      expect(result.errors.length).toBeGreaterThan(0)
    })

    it("should parse multiple CTEs with INSERT", () => {
      const result = parseToAst(
        "WITH a AS (SELECT 1 x), b AS (SELECT 2 y) INSERT INTO t SELECT * FROM a, b",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.InsertStatement
      expect(stmt.type).toBe("insert")
      expect(stmt.with).toHaveLength(2)
      expect(stmt.with![0].name).toBe("a")
      expect(stmt.with![1].name).toBe("b")
    })

    it("should parse multiple CTEs with UPDATE", () => {
      const result = parseToAst(
        "WITH a AS (SELECT 1 x), b AS (SELECT 2 y) UPDATE t SET col = a.x FROM a",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.UpdateStatement
      expect(stmt.type).toBe("update")
      expect(stmt.with).toHaveLength(2)
      expect(stmt.with![0].name).toBe("a")
      expect(stmt.with![1].name).toBe("b")
    })
  })

  describe("Set operations with ORDER BY and LIMIT", () => {
    // In QuestDB's grammar, ORDER BY/LIMIT after a set operation
    // attach to the right-hand SELECT (the last simpleSelect in the chain).

    // From QuestDB docs: query_1 UNION query_2 ORDER BY column
    it("should parse UNION with ORDER BY on right-hand side", () => {
      const result = parseToAst(
        "SELECT symbol, price FROM trades UNION SELECT symbol, price FROM quotes ORDER BY symbol",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.setOperations).toHaveLength(1)
      expect(stmt.setOperations![0].operator).toBe("UNION")
      // ORDER BY attaches to the right-hand SELECT
      const rhsSelect = stmt.setOperations![0].select
      expect(rhsSelect.orderBy).toBeDefined()
      expect(rhsSelect.orderBy).toHaveLength(1)
    })

    // From QuestDB docs: query_1 UNION query_2 LIMIT 3
    it("should parse UNION with LIMIT on right-hand side", () => {
      const result = parseToAst(
        "SELECT symbol, price FROM trades UNION SELECT symbol, price FROM quotes LIMIT 3",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.setOperations).toHaveLength(1)
      expect(stmt.setOperations![0].operator).toBe("UNION")
      // LIMIT attaches to the right-hand SELECT
      expect(stmt.setOperations![0].select.limit).toBeDefined()
    })

    it("should parse UNION ALL with ORDER BY and LIMIT on right-hand side", () => {
      const result = parseToAst(
        "SELECT symbol, price FROM trades UNION ALL SELECT symbol, price FROM quotes ORDER BY price DESC LIMIT 10",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.setOperations).toHaveLength(1)
      expect(stmt.setOperations![0].operator).toBe("UNION")
      expect(stmt.setOperations![0].all).toBe(true)
      const rhsSelect = stmt.setOperations![0].select
      expect(rhsSelect.orderBy).toBeDefined()
      expect(rhsSelect.orderBy![0].direction).toBe("desc")
      expect(rhsSelect.limit).toBeDefined()
    })

    it("should parse EXCEPT with ORDER BY on right-hand side", () => {
      const result = parseToAst(
        "SELECT symbol FROM trades EXCEPT SELECT symbol FROM delisted ORDER BY symbol",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.setOperations).toHaveLength(1)
      expect(stmt.setOperations![0].operator).toBe("EXCEPT")
      expect(stmt.setOperations![0].select.orderBy).toBeDefined()
    })

    it("should parse INTERSECT with LIMIT on right-hand side", () => {
      const result = parseToAst(
        "SELECT symbol FROM trades INTERSECT SELECT symbol FROM quotes LIMIT 5",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.setOperations).toHaveLength(1)
      expect(stmt.setOperations![0].operator).toBe("INTERSECT")
      expect(stmt.setOperations![0].select.limit).toBeDefined()
    })

    it("should parse chained set operations with ORDER BY on last", () => {
      const result = parseToAst(
        "SELECT symbol FROM t1 UNION SELECT symbol FROM t2 EXCEPT SELECT symbol FROM t3 ORDER BY symbol",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.setOperations).toHaveLength(2)
      expect(stmt.setOperations![0].operator).toBe("UNION")
      expect(stmt.setOperations![1].operator).toBe("EXCEPT")
      // ORDER BY attaches to the last set operation's SELECT
      expect(stmt.setOperations![1].select.orderBy).toBeDefined()
    })

    it("should round-trip UNION with ORDER BY and LIMIT", () => {
      const result = parseToAst(
        "SELECT symbol FROM trades UNION SELECT symbol FROM quotes ORDER BY symbol LIMIT 10",
      )
      expect(result.errors).toHaveLength(0)
      const sql = toSql(result.ast[0])
      const result2 = parseToAst(sql)
      expect(result2.errors).toHaveLength(0)
      const stmt2 = result2.ast[0] as AST.SelectStatement
      expect(stmt2.setOperations).toHaveLength(1)
      const rhsSelect = stmt2.setOperations![0].select
      expect(rhsSelect.orderBy).toBeDefined()
      expect(rhsSelect.limit).toBeDefined()
    })

    // Implicit select (bare table names) with set operations
    it("should parse bare table UNION with LIMIT on right-hand side", () => {
      const result = parseToAst("sensor_1 UNION sensor_2 LIMIT 3")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.setOperations).toHaveLength(1)
      expect(stmt.setOperations![0].operator).toBe("UNION")
      // For implicit selects, LIMIT goes on the right-hand implicit select
      // or stays on the outer level depending on grammar
    })

    it("should parse bare table UNION with ORDER BY on right-hand side", () => {
      const result = parseToAst("sensor_1 UNION sensor_2 ORDER BY ts")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.setOperations).toHaveLength(1)
    })
  })

  describe("GRANT/REVOKE — strengthened assertions", () => {
    it("should parse GRANT with full AST structure", () => {
      const result = parseToAst("GRANT SELECT ON ALL TABLES TO alice")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.GrantStatement
      expect(stmt.type).toBe("grant")
      expect(stmt.permissions).toContain("SELECT")
      expect(stmt.to.parts).toEqual(["alice"])
      expect(stmt.on).toBeDefined()
      expect(stmt.on!.allTables).toBe(true)
    })

    it("should parse REVOKE with full AST structure", () => {
      const result = parseToAst("REVOKE SELECT ON ALL TABLES FROM alice")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.RevokeStatement
      expect(stmt.type).toBe("revoke")
      expect(stmt.permissions).toContain("SELECT")
      expect(stmt.from.parts).toEqual(["alice"])
      expect(stmt.on).toBeDefined()
      expect(stmt.on!.allTables).toBe(true)
    })

    it("should parse GRANT ASSUME SERVICE ACCOUNT with full AST", () => {
      const result = parseToAst("GRANT ASSUME SERVICE ACCOUNT svc1 TO alice")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.GrantAssumeServiceAccountStatement
      expect(stmt.type).toBe("grantAssumeServiceAccount")
      expect(stmt.account.parts).toEqual(["svc1"])
      expect(stmt.to.parts).toEqual(["alice"])
      expect(stmt.grantOption).toBe(false)
    })

    it("should parse GRANT ASSUME SERVICE ACCOUNT WITH GRANT OPTION", () => {
      const result = parseToAst(
        "GRANT ASSUME SERVICE ACCOUNT svc1 TO alice WITH GRANT OPTION",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.GrantAssumeServiceAccountStatement
      expect(stmt.type).toBe("grantAssumeServiceAccount")
      expect(stmt.account.parts).toEqual(["svc1"])
      expect(stmt.to.parts).toEqual(["alice"])
      expect(stmt.grantOption).toBe(true)
    })

    it("should parse REVOKE ASSUME SERVICE ACCOUNT with full AST", () => {
      const result = parseToAst("REVOKE ASSUME SERVICE ACCOUNT svc1 FROM alice")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.RevokeAssumeServiceAccountStatement
      expect(stmt.type).toBe("revokeAssumeServiceAccount")
      expect(stmt.account.parts).toEqual(["svc1"])
      expect(stmt.from.parts).toEqual(["alice"])
    })
  })

  describe("Subquery expressions", () => {
    it("should parse scalar subquery in SELECT", () => {
      const result = parseToAst("SELECT (SELECT count() FROM trades) FROM t")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const col = stmt.columns[0] as AST.ExpressionSelectItem
      expect(col.expression.type).toBe("subquery")
      const subq = col.expression as AST.SubqueryExpression
      expect(subq.query.type).toBe("select")
    })

    it("should parse subquery in WHERE comparison", () => {
      const result = parseToAst(
        "SELECT * FROM trades WHERE price > (SELECT avg(price) FROM trades)",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.where).toBeDefined()
      expect(stmt.where!.type).toBe("binary")
      const bin = stmt.where as AST.BinaryExpression
      expect(bin.right.type).toBe("subquery")
    })

    it("should parse subquery as table source", () => {
      const result = parseToAst(
        "SELECT * FROM (SELECT symbol, price FROM trades WHERE price > 100) sub",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const from = stmt.from![0]
      expect(from.alias).toBe("sub")
      expect((from.table as AST.SelectStatement).type).toBe("select")
    })
  })

  describe("expressions", () => {
    it("should parse non-parenthesized IN with AND", () => {
      const result = parseToAst(
        "SELECT * FROM trades WHERE ts IN '2024-01-01' AND price > 100",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const where = stmt.where!
      expect(where.type).toBe("binary")
      const and = where as AST.BinaryExpression
      expect(and.operator).toBe("AND")
      expect(and.left.type).toBe("in")
      expect(and.right.type).toBe("binary")
      expect((and.right as AST.BinaryExpression).operator).toBe(">")
    })

    it("should parse non-parenthesized IN with OR", () => {
      const result = parseToAst(
        "SELECT * FROM trades WHERE ts IN yesterday() OR ts IN today()",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const where = stmt.where!
      expect(where.type).toBe("binary")
      const or = where as AST.BinaryExpression
      expect(or.operator).toBe("OR")
      expect(or.left.type).toBe("in")
      expect(or.right.type).toBe("in")
    })

    it("should parse NOT LIKE", () => {
      const result = parseToAst(
        "SELECT * FROM trades WHERE symbol NOT LIKE 'BTC%'",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.where).toBeDefined()
    })

    it("should parse NOT ILIKE", () => {
      const result = parseToAst(
        "SELECT * FROM trades WHERE symbol NOT ILIKE 'btc%'",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      expect(stmt.where).toBeDefined()
    })

    it("should roundtrip NOT LIKE through toSql", () => {
      const result = parseToAst(
        "SELECT * FROM trades WHERE symbol NOT LIKE 'BTC%'",
      )
      expect(result.errors).toHaveLength(0)
      const sql = toSql(result.ast[0])
      expect(sql.toUpperCase()).toContain("NOT LIKE")
    })

    it("should parse chained :: type casts", () => {
      const result = parseToAst("SELECT 123::int::text FROM trades")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const col = stmt.columns[0] as AST.ExpressionSelectItem
      expect(col.expression.type).toBe("typeCast")
      const outerCast = col.expression as AST.TypeCastExpression
      expect(outerCast.dataType.toUpperCase()).toBe("TEXT")
      expect(outerCast.expression.type).toBe("typeCast")
      const innerCast = outerCast.expression as AST.TypeCastExpression
      expect(innerCast.dataType.toUpperCase()).toBe("INT")
    })

    it("should roundtrip chained :: type casts through toSql", () => {
      const result = parseToAst("SELECT 123::int::text FROM trades")
      expect(result.errors).toHaveLength(0)
      const sql = toSql(result.ast[0])
      expect(sql.toUpperCase()).toContain("::INT::TEXT")
    })
  })

  describe("window functions", () => {
    it("should parse first_value with RESPECT NULLS", () => {
      const result = parseToAst(
        "SELECT first_value(price) RESPECT NULLS OVER (ORDER BY ts) FROM trades",
      )
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const col = stmt.columns[0] as AST.ExpressionSelectItem
      expect(col.expression.type).toBe("function")
    })

    it("should parse lag with RESPECT NULLS", () => {
      const result = parseToAst(
        "SELECT lag(price) RESPECT NULLS OVER (ORDER BY ts) FROM trades",
      )
      expect(result.errors).toHaveLength(0)
    })
  })

  describe("'horizon' and 'step' as identifier keywords", () => {
    // 'horizon' is not an identifier keyword (like WINDOW, ASOF, SPLICE)
    // due to HORIZON JOIN. It must be quoted to use as an identifier.
    // 'step' remains an identifier keyword.
    it("should parse quoted 'horizon' as a table name", () => {
      const result = parseToAst('SELECT * FROM "horizon"')
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const tableRef = stmt.from?.[0] as AST.TableRef
      expect((tableRef.table as AST.QualifiedName).parts).toEqual(["horizon"])
    })

    it("should parse 'step' as a column name", () => {
      const result = parseToAst("SELECT step FROM trades")
      expect(result.errors).toHaveLength(0)
    })

    it("should parse quoted 'horizon' as a column name", () => {
      const result = parseToAst('SELECT "horizon" FROM trades')
      expect(result.errors).toHaveLength(0)
    })

    it("should parse 'step' as a table name", () => {
      const result = parseToAst("SELECT * FROM step")
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0] as AST.SelectStatement
      const tableRef = stmt.from?.[0] as AST.TableRef
      expect((tableRef.table as AST.QualifiedName).parts).toEqual(["step"])
    })

    it("should round-trip quoted 'horizon' through toSql", () => {
      const sql = 'SELECT * FROM "horizon"'
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      expect(toSql(result.ast[0])).toBe(sql)
    })

    it("should round-trip 'step' through toSql", () => {
      const sql = "SELECT step FROM trades"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      expect(toSql(result.ast[0])).toBe(sql)
    })
  })

  describe("dot-prefixed number literals (.5)", () => {
    it("should parse .5 as a number literal", () => {
      const result = parseToAst("SELECT .5 FROM long_sequence(1)")
      expect(result.errors).toHaveLength(0)
    })

    it("should round-trip .5 through toSql", () => {
      const sql = "SELECT .5 FROM long_sequence(1)"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      expect(toSql(result.ast[0])).toBe(sql)
    })

    it("should parse .123e4 as a number literal", () => {
      const result = parseToAst("SELECT .123e4 FROM long_sequence(1)")
      expect(result.errors).toHaveLength(0)
    })
  })

  describe("Unicode identifiers starting with keyword prefix", () => {
    it("should parse 'inção' as an identifier", () => {
      const sql = "SELECT inção FROM trades"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
    })

    it("should round-trip Unicode identifier through toSql", () => {
      const sql = "SELECT inção FROM trades"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      expect(toSql(result.ast[0])).toBe(sql)
    })
  })

  describe("backslash in string literals", () => {
    it("should parse backslash as literal character", () => {
      const sql = "SELECT 'path\\' FROM long_sequence(1)"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
    })

    it("should round-trip backslash string through toSql", () => {
      const sql = "SELECT 'path\\' FROM long_sequence(1)"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      expect(toSql(result.ast[0])).toBe(sql)
    })

    it("should parse string with backslash before double-quote", () => {
      const sql = "SELECT 'c:\\users\\test' FROM long_sequence(1)"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      expect(toSql(result.ast[0])).toBe(sql)
    })
  })

  describe("WINDOW clause (named windows)", () => {
    it("parses the basic named-window example from the docs", () => {
      const sql =
        "SELECT timestamp, symbol, price, avg(price) OVER w AS avg_price, min(price) OVER w AS min_price, max(price) OVER w AS max_price FROM trades WHERE timestamp IN '[$today]' AND symbol = 'BTC-USDT' WINDOW w AS (ORDER BY timestamp ROWS BETWEEN 9 PRECEDING AND CURRENT ROW) LIMIT 100"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      expect(result.ast).toHaveLength(1)
      const stmt = result.ast[0]
      expect(stmt.type).toBe("select")
      if (stmt.type === "select") {
        expect(stmt.namedWindows).toHaveLength(1)
        const w = stmt.namedWindows![0]
        expect(w.name).toBe("w")
        expect(w.orderBy).toHaveLength(1)
        expect(w.frame?.mode).toBe("rows")
      }
    })

    it("parses an empty window spec (WindowFunctionTest.testNamedWindowBasic)", () => {
      const sql =
        "SELECT x, y, row_number() OVER w as row_num FROM t WINDOW w AS ()"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        expect(stmt.namedWindows).toHaveLength(1)
        const w = stmt.namedWindows![0]
        expect(w.name).toBe("w")
        expect(w.baseWindow).toBeUndefined()
        expect(w.partitionBy).toBeUndefined()
        expect(w.orderBy).toBeUndefined()
        expect(w.frame).toBeUndefined()
      }
    })

    it("parses multiple named windows separated by commas", () => {
      const sql =
        "SELECT timestamp, symbol, price, avg(price) OVER short_window AS avg_10, avg(price) OVER long_window AS avg_50 FROM trades WHERE symbol = 'BTC-USDT' WINDOW short_window AS (ORDER BY timestamp ROWS BETWEEN 9 PRECEDING AND CURRENT ROW), long_window AS (ORDER BY timestamp ROWS BETWEEN 49 PRECEDING AND CURRENT ROW) LIMIT 100"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        expect(stmt.namedWindows).toHaveLength(2)
        expect(stmt.namedWindows![0].name).toBe("short_window")
        expect(stmt.namedWindows![1].name).toBe("long_window")
      }
    })

    it("parses mixed inline OVER and named window references", () => {
      const sql =
        "SELECT timestamp, symbol, price, avg(price) OVER w AS moving_avg, row_number() OVER (PARTITION BY symbol ORDER BY timestamp) AS seq FROM trades WINDOW w AS (ORDER BY timestamp ROWS BETWEEN 9 PRECEDING AND CURRENT ROW)"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
    })

    it("parses window inheritance (WINDOW w2 AS (w1 ...))", () => {
      const sql =
        "SELECT avg(price) OVER w1 AS symbol_avg, avg(price) OVER w2 AS moving_avg FROM trades WHERE symbol = 'BTC-USDT' WINDOW w1 AS (ORDER BY timestamp), w2 AS (w1 ROWS BETWEEN 9 PRECEDING AND CURRENT ROW) LIMIT 100"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        expect(stmt.namedWindows).toHaveLength(2)
        expect(stmt.namedWindows![0].name).toBe("w1")
        expect(stmt.namedWindows![0].baseWindow).toBeUndefined()
        expect(stmt.namedWindows![1].name).toBe("w2")
        expect(stmt.namedWindows![1].baseWindow).toBe("w1")
        expect(stmt.namedWindows![1].frame?.mode).toBe("rows")
      }
    })

    it("parses a named window inside a CTE (docs example)", () => {
      const sql =
        "WITH price_stats AS (SELECT timestamp, symbol, price, avg(price) OVER w AS moving_avg, price - avg(price) OVER w AS deviation FROM trades WHERE symbol = 'BTC-USDT' WINDOW w AS (ORDER BY timestamp ROWS BETWEEN 19 PRECEDING AND CURRENT ROW)) SELECT * FROM price_stats WHERE deviation > 10 LIMIT 100"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
    })

    it("supports PARTITION BY in the window spec", () => {
      const sql =
        "SELECT avg(price) OVER w FROM trades WINDOW w AS (PARTITION BY symbol ORDER BY timestamp ROWS BETWEEN 9 PRECEDING AND CURRENT ROW)"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        const w = stmt.namedWindows![0]
        expect(w.partitionBy).toHaveLength(1)
        expect(w.orderBy).toHaveLength(1)
        expect(w.frame?.mode).toBe("rows")
      }
    })

    it("supports CUMULATIVE frame mode", () => {
      const sql =
        "SELECT avg(price) OVER w FROM trades WINDOW w AS (ORDER BY ts CUMULATIVE)"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        expect(stmt.namedWindows![0].frame?.mode).toBe("cumulative")
      }
    })

    it("supports EXCLUDE CURRENT ROW in the frame", () => {
      const sql =
        "SELECT avg(price) OVER w FROM trades WINDOW w AS (ORDER BY ts ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW EXCLUDE CURRENT ROW)"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        expect(stmt.namedWindows![0].frame?.exclude).toBe("currentRow")
      }
    })

    it("allows WINDOW clause before ORDER BY and LIMIT", () => {
      const sql =
        "SELECT avg(price) OVER w FROM trades WHERE symbol = 'BTC-USDT' WINDOW w AS (ORDER BY ts) ORDER BY symbol LIMIT 100"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      const stmt = result.ast[0]
      if (stmt.type === "select") {
        expect(stmt.namedWindows).toHaveLength(1)
        expect(stmt.orderBy).toBeDefined()
        expect(stmt.limit).toBeDefined()
      }
    })

    it("does not conflict with WINDOW JOIN (FROM clause)", () => {
      const sql =
        "SELECT t.price + 1, sum(q.price) + 10 FROM trades t WINDOW JOIN quotes q ON tag RANGE BETWEEN 1 SECOND PRECEDING AND CURRENT ROW EXCLUDE PREVAILING"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
    })

    it("round-trips a simple WINDOW clause through toSql", () => {
      const sql =
        "SELECT avg(price) OVER w FROM trades WINDOW w AS (ORDER BY ts ROWS BETWEEN 9 PRECEDING AND CURRENT ROW)"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      const regenerated = toSql(result.ast[0])
      const reparsed = parseToAst(regenerated)
      expect(reparsed.errors).toHaveLength(0)
      // The AST shape should be preserved across the round trip.
      expect(reparsed.ast[0]).toEqual(result.ast[0])
    })

    it("round-trips window inheritance through toSql", () => {
      const sql =
        "SELECT avg(price) OVER w2 FROM trades WINDOW w1 AS (ORDER BY ts), w2 AS (w1 ROWS BETWEEN 9 PRECEDING AND CURRENT ROW)"
      const result = parseToAst(sql)
      expect(result.errors).toHaveLength(0)
      const regenerated = toSql(result.ast[0])
      const reparsed = parseToAst(regenerated)
      expect(reparsed.errors).toHaveLength(0)
      expect(reparsed.ast[0]).toEqual(result.ast[0])
    })
  })
  // ===========================================================================
  // QuestDB parity: parse + AST shape for the new / modified statements
  // ===========================================================================

  describe("SAMPLE BY bare unit — parse & AST", () => {
    for (const u of ["s", "m", "h", "d", "w", "M", "y", "T", "U", "n"]) {
      it(`parses SAMPLE BY ${u}`, () => {
        const r = parseToAst(`SELECT ts, avg(x) FROM t SAMPLE BY ${u}`)
        expect(r.errors).toHaveLength(0)
        const s = r.ast[0]
        if (s.type === "select") expect(s.sampleBy?.duration).toBe(u)
      })
    }
    it("parses any other name as a SAMPLE BY expression", () => {
      // SAMPLE BY takes an expression (SqlParser.expectSample); the server
      // then wants a full period or a unit letter, sql-parser stays looser.
      const r = parseToAst("SELECT ts, avg(x) FROM t SAMPLE BY foo")
      expect(r.errors).toHaveLength(0)
    })
  })

  describe("REFRESH MATERIALIZED VIEW STATS — parse & AST", () => {
    it("STATS mode", () => {
      const r = parseToAst("REFRESH MATERIALIZED VIEW mv STATS")
      expect(r.errors).toHaveLength(0)
      const s = r.ast[0] as AST.RefreshMaterializedViewStatement
      expect(s.type).toBe("refreshMaterializedView")
      expect(s.mode).toBe("stats")
    })
  })

  describe("REBASE WAL — parse & AST", () => {
    it("ALTER TABLE ... REBASE WAL INTO dir", () => {
      const r = parseToAst("ALTER TABLE t REBASE WAL INTO 'd1'")
      expect(r.errors).toHaveLength(0)
      const s = r.ast[0] as AST.AlterTableStatement
      expect(s.action.actionType).toBe("rebaseWal")
    })
    it("ALTER MATERIALIZED VIEW ... REBASE WAL", () => {
      expect(
        parseToAst("ALTER MATERIALIZED VIEW mv REBASE WAL").errors,
      ).toHaveLength(0)
    })
  })

  describe("FORCE REINDEX PARQUET / FORCE DROP PARTITION — parse & AST", () => {
    it("bare FORCE REINDEX PARQUET", () => {
      const r = parseToAst("ALTER TABLE t FORCE REINDEX PARQUET")
      expect(r.errors).toHaveLength(0)
      const s = r.ast[0] as AST.AlterTableStatement
      expect(s.action).toEqual({ actionType: "forceReindexParquet" })
    })
    it("FORCE REINDEX PARQUET with COLUMN and PARTITION LIST", () => {
      const r = parseToAst(
        "ALTER TABLE t FORCE REINDEX PARQUET COLUMN b PARTITION LIST '2024-01-01', '2024-01-02'",
      )
      expect(r.errors).toHaveLength(0)
      const s = r.ast[0] as AST.AlterTableStatement
      expect(s.action).toEqual({
        actionType: "forceReindexParquet",
        column: "b",
        partitions: ["2024-01-01", "2024-01-02"],
      })
    })
    it("FORCE REINDEX PARQUET with PARTITION LIST only", () => {
      const r = parseToAst(
        "ALTER TABLE t FORCE REINDEX PARQUET PARTITION LIST '2024-01-01'",
      )
      expect(r.errors).toHaveLength(0)
      const s = r.ast[0] as AST.AlterTableStatement
      expect(s.action).toEqual({
        actionType: "forceReindexParquet",
        partitions: ["2024-01-01"],
      })
    })
    it("FORCE DROP PARTITION LIST", () => {
      const r = parseToAst(
        "ALTER TABLE t FORCE DROP PARTITION LIST '2024-01-01', '2024-01-02'",
      )
      expect(r.errors).toHaveLength(0)
      const s = r.ast[0] as AST.AlterTableStatement
      expect(s.action).toEqual({
        actionType: "forceDropPartition",
        partitions: ["2024-01-01", "2024-01-02"],
      })
    })
    it("rejects FORCE REINDEX without PARQUET", () => {
      expect(
        parseToAst("ALTER TABLE t FORCE REINDEX COLUMN b").errors.length,
      ).toBeGreaterThan(0)
    })
    it("rejects FORCE REINDEX PARQUET PARTITION without LIST", () => {
      expect(
        parseToAst("ALTER TABLE t FORCE REINDEX PARQUET PARTITION '2024-01-01'")
          .errors.length,
      ).toBeGreaterThan(0)
    })
  })

  describe("COMPACT (Enterprise cold storage) — parse & AST", () => {
    it("COMPACT PARTITION LIST in the default mode", () => {
      const r = parseToAst(
        "ALTER TABLE trades COMPACT PARTITION LIST '2026-02-10', '2026-02-11'",
      )
      expect(r.errors).toHaveLength(0)
      const s = r.ast[0] as AST.AlterTableStatement
      expect(s.action).toEqual({
        actionType: "compactPartition",
        partitions: ["2026-02-10", "2026-02-11"],
      })
    })
    it("COMPACT BASE PARTITION LIST", () => {
      const r = parseToAst(
        "ALTER TABLE trades COMPACT BASE PARTITION LIST '2026-02-10'",
      )
      expect(r.errors).toHaveLength(0)
      const s = r.ast[0] as AST.AlterTableStatement
      expect(s.action).toEqual({
        actionType: "compactPartition",
        mode: "base",
        partitions: ["2026-02-10"],
      })
    })
    it.each([
      ["\"2026-02-10\", '2026-02-11'", ["2026-02-10", "2026-02-11"]],
      ["2026, \"2025\", '2024', `2023`", ["2026", "2025", "2024", "2023"]],
    ])("normalizes partition names in LIST %s", (list, partitions) => {
      const r = parseToAst(`ALTER TABLE trades COMPACT PARTITION LIST ${list}`)
      expect(r.errors).toHaveLength(0)
      expect((r.ast[0] as AST.AlterTableStatement).action).toEqual({
        actionType: "compactPartition",
        partitions,
      })
      const roundTrip = parseToAst(toSql(r.ast[0]))
      expect(roundTrip.errors).toHaveLength(0)
      expect(roundTrip.ast).toEqual(r.ast)
    })
    it("COMPACT RESIDUAL PARTITION WHERE", () => {
      const r = parseToAst(
        "ALTER TABLE trades COMPACT RESIDUAL PARTITION WHERE timestamp < '2026-03-01'",
      )
      expect(r.errors).toHaveLength(0)
      const action = (r.ast[0] as AST.AlterTableStatement)
        .action as AST.CompactPartitionAction
      expect(action.actionType).toBe("compactPartition")
      expect(action.mode).toBe("residual")
      expect(action.partitions).toBeUndefined()
      expect(action.where).toMatchObject({ type: "binary", operator: "<" })
    })
    it("COMPACT CANCEL", () => {
      const r = parseToAst("ALTER TABLE trades COMPACT CANCEL")
      expect(r.errors).toHaveLength(0)
      const s = r.ast[0] as AST.AlterTableStatement
      expect(s.action).toEqual({ actionType: "compactCancel" })
    })
    it("keeps COMPACT, BASE and RESIDUAL usable as names", () => {
      const r = parseToAst(
        "ALTER TABLE residual COMPACT RESIDUAL PARTITION LIST '2020-01-01'",
      )
      expect(r.errors).toHaveLength(0)
      expect((r.ast[0] as AST.AlterTableStatement).action).toEqual({
        actionType: "compactPartition",
        mode: "residual",
        partitions: ["2020-01-01"],
      })
      expect(
        parseToAst("SELECT compact, base, residual FROM compact").errors,
      ).toHaveLength(0)
    })
    it("rejects COMPACT BASE without PARTITION", () => {
      expect(
        parseToAst("ALTER TABLE t COMPACT BASE").errors.length,
      ).toBeGreaterThan(0)
    })
    it("rejects COMPACT PARTITION without LIST or WHERE", () => {
      expect(
        parseToAst("ALTER TABLE t COMPACT PARTITION '2020-01-01'").errors
          .length,
      ).toBeGreaterThan(0)
    })
    it("rejects BASE and RESIDUAL together", () => {
      expect(
        parseToAst(
          "ALTER TABLE t COMPACT BASE RESIDUAL PARTITION LIST '2020-01-01'",
        ).errors.length,
      ).toBeGreaterThan(0)
    })
  })

  describe("SHOW CREATE DATABASE — parse & AST", () => {
    it("bare", () => {
      const s = parseToAst("SHOW CREATE DATABASE").ast[0] as AST.ShowStatement
      expect(s.showType).toBe("createDatabase")
    })
    it("EXCLUDE (list)", () => {
      const s = parseToAst("SHOW CREATE DATABASE EXCLUDE (users, groups)")
        .ast[0] as AST.ShowStatement
      expect(s.databaseInclude).toEqual({
        mode: "exclude",
        categories: ["users", "groups"],
      })
    })
    it("`all` inside the category list", () => {
      expect(
        parseToAst("SHOW CREATE DATABASE INCLUDE (tables, all)").errors,
      ).toHaveLength(0)
    })

    // The nine category names are now registered grammar constants (previously
    // schema/views/acl/materialized_views/service_accounts lexed as plain
    // Identifier). Each must still parse and round-trip into the AST as its
    // lowercase name.
    it("captures every category name", () => {
      const s = parseToAst(
        "SHOW CREATE DATABASE INCLUDE (tables, views, materialized_views, users, groups, service_accounts, permissions, schema, acl)",
      ).ast[0] as AST.ShowStatement
      expect(s.databaseInclude).toEqual({
        mode: "include",
        categories: [
          "tables",
          "views",
          "materialized_views",
          "users",
          "groups",
          "service_accounts",
          "permissions",
          "schema",
          "acl",
        ],
      })
    })

    // Registering these as constants must NOT make them reserved — they stay
    // usable as table/column names and aliases.
    it("newly-registered category words remain usable as identifiers", () => {
      for (const sql of [
        "SELECT schema, views, acl FROM t",
        "CREATE TABLE t (schema INT, views LONG, acl STRING, ts TIMESTAMP) TIMESTAMP(ts)",
        "SELECT * FROM schema",
        "SELECT views AS materialized_views FROM t",
      ]) {
        expect(parseToAst(sql).errors, sql).toHaveLength(0)
      }
    })
  })

  describe("table FORMAT — parse & AST", () => {
    it("CREATE TABLE ... FORMAT PARQUET", () => {
      const s = parseToAst(
        "CREATE TABLE t (a INT) TIMESTAMP(a) PARTITION BY DAY FORMAT PARQUET WAL",
      ).ast[0] as AST.CreateTableStatement
      expect(s.tableFormat).toBe("parquet")
    })
    it("ALTER TABLE ... SET FORMAT NATIVE", () => {
      expect(parseToAst("ALTER TABLE t SET FORMAT NATIVE").errors).toHaveLength(
        0,
      )
    })
  })

  describe("SWITCH ROLE / STATUS — parse & AST", () => {
    it("SWITCH ROLE TO REPLICA TIMEOUT n", () => {
      const s = parseToAst("SWITCH ROLE TO REPLICA TIMEOUT 5000")
        .ast[0] as AST.SwitchStatement
      expect(s.type).toBe("switch")
      expect(s.action).toBe("role")
      expect(s.role).toBe("REPLICA")
      expect(s.timeout).toBe(5000)
    })
    it("SWITCH STATUS", () => {
      const s = parseToAst("SWITCH STATUS").ast[0] as AST.SwitchStatement
      expect(s.action).toBe("status")
    })
    it("switch() function is unaffected", () => {
      expect(
        parseToAst("SELECT switch(x, 1, 'a', 'b') FROM t").errors,
      ).toHaveLength(0)
    })
  })

  describe("SWITCH COLD STORAGE — parse & AST", () => {
    it("parses a forced manager switch with a timeout", () => {
      const result = parseToAst(
        "SWITCH COLD STORAGE ROLE TO MANAGER FORCE TIMEOUT 10000",
      )
      expect(result.errors).toHaveLength(0)
      expect(result.ast).toHaveLength(1)

      const statement = result.ast[0] as AST.SwitchStatement
      expect(statement.type).toBe("switch")
      expect(statement.action).toBe("coldStorageRole")
      expect(statement.role).toBe("MANAGER")
      expect(statement.force).toBe(true)
      expect(statement.timeout).toBe(10000)
    })

    it("parses a refresher switch without FORCE", () => {
      const statement = parseToAst(
        "SWITCH COLD STORAGE ROLE TO REFRESHER TIMEOUT 30000",
      ).ast[0] as AST.SwitchStatement

      expect(statement.action).toBe("coldStorageRole")
      expect(statement.role).toBe("REFRESHER")
      expect(statement.force).toBeUndefined()
      expect(statement.timeout).toBe(30000)
    })

    it("parses cold storage status", () => {
      const statement = parseToAst("SWITCH COLD STORAGE STATUS")
        .ast[0] as AST.SwitchStatement

      expect(statement.action).toBe("coldStorageStatus")
      expect(statement.role).toBeUndefined()
    })

    it("is case-insensitive", () => {
      expect(
        parseToAst("sWiTcH cOlD sToRaGe rOlE tO mAnAgEr fOrCe tImEoUt 10000")
          .errors,
      ).toHaveLength(0)
    })

    it("keeps the new non-reserved keywords usable as identifiers", () => {
      expect(
        parseToAst(
          "SELECT cold, force, manager, refresher FROM cold AS manager",
        ).errors,
      ).toHaveLength(0)
    })
  })

  describe("GRANT/REVOKE column wildcard + EXCLUDE — parse & AST", () => {
    it("wildcard", () => {
      const r = parseToAst("GRANT SELECT ON tab(*) TO alice")
      expect(r.errors).toHaveLength(0)
      expect(JSON.stringify(r.ast[0])).toContain('"allColumns":true')
    })
    it("wildcard EXCLUDE", () => {
      const r = parseToAst("GRANT SELECT ON tab(* EXCLUDE(a, b)) TO alice")
      expect(r.errors).toHaveLength(0)
      expect(JSON.stringify(r.ast[0])).toContain('"excludeColumns":["a","b"]')
    })
    it("3-word permission and CONVERT PARTITION permission parse", () => {
      expect(
        parseToAst("GRANT SET TABLE FORMAT ON t TO alice").errors,
      ).toHaveLength(0)
      expect(
        parseToAst("GRANT CONVERT PARTITION TO PARQUET ON tab TO alice").errors,
      ).toHaveLength(0)
    })
  })

  describe("mat-view EXPIRE ROWS — parse & AST", () => {
    it("KEEP LATEST PARTITION BY", () => {
      const s = parseToAst(
        "CREATE MATERIALIZED VIEW mv AS (SELECT * FROM base) EXPIRE ROWS KEEP LATEST PARTITION BY sym",
      ).ast[0] as AST.CreateMaterializedViewStatement
      expect(s.expireRows?.mode).toBe("keepLatest")
    })
    it("KEEP N HIGHEST ON col PARTITION BY", () => {
      const s = parseToAst(
        "CREATE MATERIALIZED VIEW mv AS (SELECT * FROM base) EXPIRE ROWS KEEP 2 HIGHEST ON v PARTITION BY k",
      ).ast[0] as AST.CreateMaterializedViewStatement
      expect(s.expireRows).toEqual({
        mode: "keepExtremum",
        extremum: "highest",
        column: "v",
        keepCount: 2,
        partitionBy: ["k"],
      })
    })
    it("KEEP HIGHEST without ON is rejected", () => {
      expect(
        parseToAst(
          "CREATE MATERIALIZED VIEW mv AS (SELECT * FROM base) EXPIRE ROWS KEEP HIGHEST v PARTITION BY k",
        ).errors.length,
      ).toBeGreaterThan(0)
    })
    it("ALTER ... DROP EXPIRE", () => {
      expect(
        parseToAst("ALTER MATERIALIZED VIEW mv DROP EXPIRE").errors,
      ).toHaveLength(0)
    })
  })

  describe("LIVE VIEWS — parse & AST", () => {
    it("CREATE with clauses", () => {
      const s = parseToAst(
        "CREATE LIVE VIEW lv FLUSH EVERY 5s IN MEMORY 1h START FROM BEGINNING AS (SELECT * FROM t)",
      ).ast[0] as AST.CreateLiveViewStatement
      expect(s.type).toBe("createLiveView")
      expect(s.flushEvery).toBe("5s")
      expect(s.inMemory).toBe("1h")
      expect(s.startFrom).toEqual({ kind: "beginning" })
    })
    it("ALTER LIVE VIEW RESUME WAL FROM TXN", () => {
      expect(
        parseToAst("ALTER LIVE VIEW lv RESUME WAL FROM TXN 1").errors,
      ).toHaveLength(0)
    })
    it("SHOW CREATE LIVE VIEW", () => {
      const s = parseToAst("SHOW CREATE LIVE VIEW lv")
        .ast[0] as AST.ShowStatement
      expect(s.showType).toBe("createLiveView")
    })
    it("ANCHOR in named window and inline OVER", () => {
      expect(
        parseToAst(
          "SELECT avg(x) OVER w FROM t WINDOW w AS (ORDER BY ts ANCHOR DAILY '09:30')",
        ).errors,
      ).toHaveLength(0)
      expect(
        parseToAst(
          "SELECT avg(x) OVER (ORDER BY ts ANCHOR EXPRESSION timestamp_floor('1d', ts)) FROM t",
        ).errors,
      ).toHaveLength(0)
    })
  })

  describe("COPY PERMISSIONS — parse & AST", () => {
    it("COPY PERMISSIONS FROM src TO dst", () => {
      const s = parseToAst("COPY PERMISSIONS FROM src TO dst")
        .ast[0] as AST.CopyPermissionsStatement
      expect(s.type).toBe("copyPermissions")
    })
  })

  describe("posting index — parse & AST", () => {
    it("column TYPE POSTING DELTA INCLUDE", () => {
      const s = parseToAst(
        "CREATE TABLE t (s SYMBOL INDEX TYPE POSTING DELTA INCLUDE (a, b), a INT, b INT, ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY",
      ).ast[0] as AST.CreateTableStatement
      expect(s.columns![0].indexType).toBe("posting_delta")
      expect(s.columns![0].indexInclude).toEqual(["a", "b"])
    })
    it("table-level INDEX(col TYPE POSTING)", () => {
      expect(
        parseToAst(
          "CREATE TABLE t (s SYMBOL, ts TIMESTAMP), INDEX(s TYPE POSTING) TIMESTAMP(ts) PARTITION BY DAY",
        ).errors,
      ).toHaveLength(0)
    })
    it("ALTER COLUMN ADD INDEX TYPE POSTING INCLUDE", () => {
      expect(
        parseToAst(
          "ALTER TABLE t ALTER COLUMN sym ADD INDEX TYPE POSTING INCLUDE (p)",
        ).errors,
      ).toHaveLength(0)
    })
  })

  describe("dynamic WINDOW JOIN bound — parse", () => {
    it("column / cast expression bound", () => {
      expect(
        parseToAst(
          "SELECT * FROM t WINDOW JOIN p ON t.sym = p.sym RANGE BETWEEN wndBound SECONDS PRECEDING AND wndBound SECONDS FOLLOWING",
        ).errors,
      ).toHaveLength(0)
    })
  })

  describe("multi-RHS HORIZON JOIN — parse", () => {
    it("chained HORIZON JOINs before one trailing LIST", () => {
      expect(
        parseToAst(
          "SELECT * FROM trades t HORIZON JOIN bids AS b ON (t.sym = b.sym) HORIZON JOIN asks AS a ON (t.sym = a.sym) LIST (-1s, 0s, 1s) AS h",
        ).errors,
      ).toHaveLength(0)
    })
  })

  describe("new function names — parse", () => {
    const fns = [
      "SELECT sleep(1.5)",
      "SELECT regr_r2(y, x) FROM t",
      "SELECT is_end_of_month(ts) FROM t",
      "SELECT kurtosis(x), skewness(x) FROM t",
      "SELECT array_agg(x) FROM t",
      "SELECT * FROM live_views()",
      "SELECT cume_dist() OVER (ORDER BY x) FROM t",
      "SELECT ntile(4) OVER (ORDER BY x) FROM t",
      "SELECT * FROM backups()",
    ]
    for (const q of fns)
      it(`parses: ${q}`, () => expect(parseToAst(q).errors).toHaveLength(0))
  })

  // ===========================================================================
  // QuestDB parity: round-trip over the SQL harvested from each feature's own
  // QuestDB / QuestDB-Enterprise test suite (see commits-since-release.md).
  // ===========================================================================

  describe("SAMPLE BY bare unit (QuestDB #7391) — round-trip", () => {
    const queries = [
      "select ts, avg(x) from fromto sample by w from '2017-12-20' to '2018-01-31' fill(null) align to calendar",
    ]
    for (const query of queries) {
      it(`round-trips: ${query.slice(0, 64)}`, () => {
        const r = parseToAst(query)
        expect(r.errors, JSON.stringify(r.errors)).toHaveLength(0)
        const r2 = parseToAst(toSql(r.ast[0]))
        expect(r2.errors).toHaveLength(0)
        expect(r2.ast[0].type).toBe(r.ast[0].type)
      })
    }
  })

  describe("REFRESH MATERIALIZED VIEW STATS (QuestDB #7112) — round-trip", () => {
    const queries = ["refresh materialized view price_1h stats"]
    for (const query of queries) {
      it(`round-trips: ${query.slice(0, 64)}`, () => {
        const r = parseToAst(query)
        expect(r.errors, JSON.stringify(r.errors)).toHaveLength(0)
        const r2 = parseToAst(toSql(r.ast[0]))
        expect(r2.errors).toHaveLength(0)
        expect(r2.ast[0].type).toBe(r.ast[0].type)
      })
    }
  })

  describe("REBASE WAL (QuestDB #7239) — round-trip", () => {
    const queries = [
      "alter table t rebase wal",
      "alter table base_price rebase wal",
      "alter materialized view price_1h rebase wal",
    ]
    for (const query of queries) {
      it(`round-trips: ${query.slice(0, 64)}`, () => {
        const r = parseToAst(query)
        expect(r.errors, JSON.stringify(r.errors)).toHaveLength(0)
        const r2 = parseToAst(toSql(r.ast[0]))
        expect(r2.errors).toHaveLength(0)
        expect(r2.ast[0].type).toBe(r.ast[0].type)
      })
    }
  })

  describe("FORCE REINDEX PARQUET (QuestDB #8139) — round-trip", () => {
    const queries = [
      "alter table t force reindex parquet",
      "alter table t force reindex parquet column b",
      "alter table t force reindex parquet partition list '2024-01-01', '2024-01-02'",
      "alter table t force reindex parquet column b partition list '2024-01-02'",
      "alter table t force drop partition list '2024-01-01', '2024-01-02'",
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

  describe("COMPACT (Enterprise cold storage) — round-trip", () => {
    const queries = [
      "alter table t compact partition list '2024-01-01'",
      "alter table t compact base partition list '2024-01-01', '2024-01-02'",
      "alter table t compact residual partition list '2024-01-02'",
      "alter table t compact base partition where ts < '2024-03-01'",
      "alter table t compact partition where ts in '2024-02'",
      "alter table t compact cancel",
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

  describe("SHOW CREATE DATABASE (QuestDB #7232) — round-trip", () => {
    const queries = [
      "SHOW CREATE DATABASE",
      "SHOW CREATE DATABASE INCLUDE (TABLES)",
      "SHOW CREATE DATABASE INCLUDE (SCHEMA)",
      "SHOW CREATE DATABASE EXCLUDE (VIEWS)",
      "SHOW CREATE DATABASE INCLUDE ALL",
      "SHOW CREATE DATABASE INCLUDE (USERS)",
      "SHOW CREATE DATABASE INCLUDE (GROUPS)",
      "SHOW CREATE DATABASE INCLUDE (SERVICE_ACCOUNTS)",
      "SHOW CREATE DATABASE INCLUDE (PERMISSIONS)",
      "SHOW CREATE DATABASE INCLUDE (ACL)",
      "SHOW CREATE DATABASE INCLUDE (PERMISSIONS, TABLES)",
      "SHOW CREATE DATABASE INCLUDE (ALL)",
      "SHOW CREATE DATABASE INCLUDE (VIEWS)",
      "SHOW CREATE DATABASE INCLUDE (MATERIALIZED_VIEWS)",
      "SHOW CREATE DATABASE EXCLUDE ALL",
    ]
    for (const query of queries) {
      it(`round-trips: ${query.slice(0, 64)}`, () => {
        const r = parseToAst(query)
        expect(r.errors, JSON.stringify(r.errors)).toHaveLength(0)
        const r2 = parseToAst(toSql(r.ast[0]))
        expect(r2.errors).toHaveLength(0)
        expect(r2.ast[0].type).toBe(r.ast[0].type)
      })
    }
  })

  describe("table FORMAT PARQUET|NATIVE (QuestDB #7107) — round-trip", () => {
    const queries = [
      "CREATE TABLE tango (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY FORMAT PARQUET WAL",
      "CREATE TABLE tango (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY WAL FORMAT PARQUET",
      "CREATE TABLE tango (ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY FORMAT NATIVE WAL",
      "CREATE TABLE tango (ts TIMESTAMP, n LONG) TIMESTAMP(ts) PARTITION BY DAY WAL DEDUP UPSERT KEYS(ts) FORMAT PARQUET",
      "CREATE TABLE tango (ts TIMESTAMP, n LONG) TIMESTAMP(ts) PARTITION BY DAY WAL FORMAT PARQUET DEDUP UPSERT KEYS(ts)",
      "CREATE TABLE tango (val INT, ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY WAL FORMAT PARQUET",
      "CREATE TABLE tango (val INT PARQUET(BLOOM_FILTER), ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY WAL FORMAT PARQUET",
      "CREATE TABLE tango (ts TIMESTAMP, sym SYMBOL, n LONG) TIMESTAMP(ts) PARTITION BY DAY FORMAT PARQUET WAL",
      "CREATE TABLE tango (ts TIMESTAMP, s STRING, v VARCHAR, b BINARY) TIMESTAMP(ts) PARTITION BY DAY FORMAT PARQUET WAL",
      "CREATE TABLE tango (ts TIMESTAMP PARQUET(plain), v LONG) TIMESTAMP(ts) PARTITION BY DAY FORMAT PARQUET WAL",
      "CREATE TABLE 'tango' (ts TIMESTAMP) timestamp(ts) PARTITION BY DAY FORMAT PARQUET",
      "ALTER TABLE tango SET FORMAT NATIVE",
      "ALTER TABLE tango SET FORMAT PARQUET",
      "ALTER TABLE no_partition SET FORMAT NATIVE",
    ]
    for (const query of queries) {
      it(`round-trips: ${query.slice(0, 64)}`, () => {
        const r = parseToAst(query)
        expect(r.errors, JSON.stringify(r.errors)).toHaveLength(0)
        const r2 = parseToAst(toSql(r.ast[0]))
        expect(r2.errors).toHaveLength(0)
        expect(r2.ast[0].type).toBe(r.ast[0].type)
      })
    }
  })

  describe("SWITCH ROLE / SWITCH STATUS (Enterprise #1024) — round-trip", () => {
    const queries = [
      "SWITCH ROLE TO REPLICA",
      "SWITCH ROLE TO PRIMARY",
      "SWITCH STATUS",
      "SWITCH ROLE TO REPLICA TIMEOUT 10000",
      "SWITCH ROLE TO PRIMARY TIMEOUT 10000",
      "SWITCH ROLE TO REPLICA TIMEOUT 1",
      "SWITCH ROLE TO REPLICA TIMEOUT 500",
      "SWITCH ROLE TO REPLICA TIMEOUT 8000",
      "SWITCH ROLE TO REPLICA TIMEOUT 42000",
      "SWITCH ROLE TO PRIMARY TIMEOUT 1000",
      "SWITCH ROLE TO PRIMARY TIMEOUT 2000",
      "SWITCH ROLE TO PRIMARY TIMEOUT 42000",
    ]
    for (const query of queries) {
      it(`round-trips: ${query.slice(0, 64)}`, () => {
        const r = parseToAst(query)
        expect(r.errors, JSON.stringify(r.errors)).toHaveLength(0)
        const r2 = parseToAst(toSql(r.ast[0]))
        expect(r2.errors).toHaveLength(0)
        expect(r2.ast[0].type).toBe(r.ast[0].type)
      })
    }
  })

  describe("SWITCH COLD STORAGE (Enterprise #989) — round-trip", () => {
    const queries = [
      "SWITCH COLD STORAGE STATUS",
      "SWITCH COLD STORAGE ROLE TO MANAGER",
      "SWITCH COLD STORAGE ROLE TO MANAGER FORCE",
      "SWITCH COLD STORAGE ROLE TO MANAGER TIMEOUT 10000",
      "SWITCH COLD STORAGE ROLE TO MANAGER FORCE TIMEOUT 10000",
      "SWITCH COLD STORAGE ROLE TO REFRESHER",
      "SWITCH COLD STORAGE ROLE TO REFRESHER TIMEOUT 30000",
    ]

    for (const query of queries) {
      it(`round-trips: ${query}`, () => {
        const parsed = parseToAst(query)
        expect(parsed.errors, JSON.stringify(parsed.errors)).toHaveLength(0)

        const reparsed = parseToAst(toSql(parsed.ast[0]))
        expect(reparsed.errors).toHaveLength(0)
        expect(reparsed.ast[0]).toEqual(parsed.ast[0])
      })
    }
  })

  describe("GRANT/REVOKE column wildcard + EXCLUDE (Enterprise #1033) — round-trip", () => {
    const queries = [
      "grant select on t1(*) to ddd",
      "grant select on t1(* exclude(b, c)) to ddd",
      "grant select on t1(* exclude(b)) to ddd with grant option",
      'grant select on t1(* exclude("a", "B")) to ddd',
      "grant select on t1(* exclude(c)) to ddd",
      "grant all on t1(*) to ddd",
      "grant select, update on t1(*) to ddd",
      "grant select on t1(a, b), t2(*), t3(* exclude(q)) to ddd",
      "grant select on t1(* exclude(a)), t2(* exclude(z)) to ddd",
      "grant select on mv1(* exclude(avg_x)) to ddd",
      "grant select on mv1(*) to ddd",
      "grant select on v1(*) to ddd",
      "grant select on v1(* exclude(a)) to ddd",
      "GRANT SELECT ON tgs1(* EXCLUDE(b)) TO ugs1",
      "GRANT SELECT ON tgs1(*) TO ugs1",
      "revoke select on t1(*) from ddd",
    ]
    for (const query of queries) {
      it(`round-trips: ${query.slice(0, 64)}`, () => {
        const r = parseToAst(query)
        expect(r.errors, JSON.stringify(r.errors)).toHaveLength(0)
        const r2 = parseToAst(toSql(r.ast[0]))
        expect(r2.errors).toHaveLength(0)
        expect(r2.ast[0].type).toBe(r.ast[0].type)
      })
    }
  })

  describe("mat-view EXPIRE ROWS (QuestDB #7263) — round-trip", () => {
    const queries = [
      "create materialized view mv as (select * from base) EXPIRE ROWS WHEN v < 2.0",
      "create materialized view mv as (select * from base) expire rows when v < 2.0 cleanup every 30m",
      "create materialized view mv as (select * from base) EXPIRE ROWS WHEN v < 2.0 cleanup every 15m",
      "create materialized view mv as (select * from base) expire rows when v < 2.0 cleanup every 90m",
      "create materialized view mv as (select * from base) EXPIRE ROWS WHEN (v < 2.0) CLEANUP EVERY 30m",
      "create materialized view mv as (select * from base) EXPIRE ROWS WHEN cleanup > 5",
      "create materialized view mv as (select * from base) expire rows when v < 0",
      "create materialized view mv as (select * from base) expire rows when v < 0.0",
      "create materialized view mv as (select * from base) expire rows when v > 100",
      "create materialized view mv as (select * from base) expire rows when ts < '2024-01-02T00:00:00.000000Z'",
      "create materialized view mv as (select * from base) expire rows when ts < '2024-01-02T00:00:00.000000Z' cleanup every 1h",
      "create materialized view mv as (select * from base) expire rows when ts <= '2024-01-02T00:00:00.000000Z'",
      "create materialized view mv as (select * from base) expire rows when ts < dateadd('d', -1, now())",
      "create materialized view mv as (select * from base) expire rows when ts < now()",
      "create materialized view mv as (select * from base) expire rows when ts > now()",
      "create materialized view mv as (select * from base) expire rows when ts < cast(null as timestamp)",
      "create materialized view mv as (select * from base) expire rows keep highest on v partition by k",
      "create materialized view mv as (select * from base) expire rows keep 2 lowest on v partition by k, j cleanup every 1h",
      "create materialized view mv as (select * from base) expire rows keep lowest on v",
      "create materialized view mv as (select * from base) expire rows when v < 2.0 in volume 'v1'",
      "alter materialized view mv set expire rows keep 1 highest on v partition by k",
    ]
    for (const query of queries) {
      it(`round-trips: ${query.slice(0, 64)}`, () => {
        const r = parseToAst(query)
        expect(r.errors, JSON.stringify(r.errors)).toHaveLength(0)
        const r2 = parseToAst(toSql(r.ast[0]))
        expect(r2.errors).toHaveLength(0)
        expect(r2.ast[0].type).toBe(r.ast[0].type)
      })
    }
  })

  describe("LIVE VIEWS (QuestDB #6939) — round-trip", () => {
    const queries = [
      "CREATE LIVE VIEW lv FLUSH EVERY 1s START FROM NOW AS SELECT ts, x, count(*) OVER (PARTITION BY x ORDER BY ts ROWS BETWEEN 1 PRECEDING AND CURRENT ROW) AS rn FROM base",
      "CREATE LIVE VIEW lv FLUSH EVERY 100ms START FROM NOW AS SELECT ts, sym, x, count(*) OVER (PARTITION BY g ORDER BY ts ROWS BETWEEN 1_000_000 PRECEDING AND CURRENT ROW) AS rn FROM base",
      "CREATE LIVE VIEW IF NOT EXISTS lv FLUSH EVERY 1s START FROM NOW AS SELECT ts, x, count(*) OVER (PARTITION BY x ORDER BY ts ROWS BETWEEN 1 PRECEDING AND CURRENT ROW) AS rn FROM base",
      "CREATE LIVE VIEW lv FLUSH EVERY 1_200s IN MEMORY 1_800s START FROM NOW AS SELECT ts, x, count(*) OVER (PARTITION BY x ORDER BY ts ROWS BETWEEN 1 PRECEDING AND CURRENT ROW) AS rn FROM base",
      "CREATE LIVE VIEW lv2 FLUSH EVERY 1_500ms START FROM NOW AS SELECT ts, x, count(*) OVER (PARTITION BY x ORDER BY ts ROWS BETWEEN 1 PRECEDING AND CURRENT ROW) AS rn FROM base",
      "CREATE LIVE VIEW lv0 FLUSH EVERY 1s START FROM BEGINNING AS SELECT ts, x, count(*) OVER (PARTITION BY 0 ORDER BY ts ROWS BETWEEN 1000000 PRECEDING AND CURRENT ROW) AS rn FROM base WHERE x > 0",
      "CREATE LIVE VIEW lv FLUSH EVERY 1s START FROM '2026-04-01T00:00:15.000000Z' AS SELECT ts, x, count(*) OVER (PARTITION BY x ORDER BY ts ROWS BETWEEN 1 PRECEDING AND CURRENT ROW) AS rn FROM base",
      "CREATE LIVE VIEW lv FLUSH EVERY 1s START FROM '2026-04-01T00:00:15.000000123Z' AS SELECT ts, x, count(*) OVER (PARTITION BY x ORDER BY ts ROWS BETWEEN 1 PRECEDING AND CURRENT ROW) AS rn FROM base_ns",
      "CREATE LIVE VIEW lv FLUSH EVERY 1s START FROM NOW AS (SELECT ts, x, count(*) OVER (PARTITION BY x ORDER BY ts ROWS BETWEEN 1 PRECEDING AND CURRENT ROW) AS rn FROM tab)",
      'CREATE LIVE VIEW "select" FLUSH EVERY 1s START FROM NOW AS SELECT ts, x, count(*) OVER (PARTITION BY x ORDER BY ts ROWS BETWEEN 1 PRECEDING AND CURRENT ROW) AS rn FROM base',
      "CREATE LIVE VIEW public.lv FLUSH EVERY 1s START FROM NOW AS SELECT ts, x, count(*) OVER (PARTITION BY x ORDER BY ts ROWS BETWEEN 1 PRECEDING AND CURRENT ROW) AS rn FROM base",
      "CREATE LIVE VIEW lv FLUSH EVERY 1s START FROM NOW AS SELECT ts, sym, sum(x) OVER w AS s FROM base WINDOW w AS (PARTITION BY sym ORDER BY ts ANCHOR EXPRESSION timestamp_floor('1d', ts))",
      "CREATE LIVE VIEW lv_daily FLUSH EVERY 1s START FROM NOW AS SELECT ts, sym, x, row_number() OVER w AS rn FROM base WINDOW w AS (PARTITION BY sym ORDER BY ts ANCHOR DAILY '00:00')",
      "CREATE LIVE VIEW lv FLUSH EVERY 1s START FROM NOW AS SELECT ts, sym, sum(x) OVER w AS s FROM base WINDOW w AS (PARTITION BY sym ORDER BY ts ANCHOR DAILY '09:30')",
      "CREATE LIVE VIEW lv FLUSH EVERY 1s START FROM NOW AS SELECT ts, sym, sum(x) OVER w AS s FROM base WINDOW w AS (PARTITION BY sym ORDER BY ts ANCHOR DAILY '00:00' 'Europe/London')",
      "CREATE LIVE VIEW lv FLUSH EVERY 1s START FROM NOW AS SELECT ts, sym, sum(x) OVER w AS s FROM base WINDOW w AS (PARTITION BY sym ORDER BY ts ANCHOR EXPRESSION timestamp_floor('4h', ts))",
    ]
    for (const query of queries) {
      it(`round-trips: ${query.slice(0, 64)}`, () => {
        const r = parseToAst(query)
        expect(r.errors, JSON.stringify(r.errors)).toHaveLength(0)
        const r2 = parseToAst(toSql(r.ast[0]))
        expect(r2.errors).toHaveLength(0)
        expect(r2.ast[0].type).toBe(r.ast[0].type)
      })
    }
  })

  describe("COPY PERMISSIONS (Enterprise #939) — round-trip", () => {
    const queries = [
      "COPY PERMISSIONS FROM src TO dst",
      "COPY PERMISSIONS FROM src TO dst;",
      "COPY PERMISSIONS FROM 'my table' TO 'other table'",
    ]
    for (const query of queries) {
      it(`round-trips: ${query.slice(0, 64)}`, () => {
        const r = parseToAst(query)
        expect(r.errors, JSON.stringify(r.errors)).toHaveLength(0)
        const r2 = parseToAst(toSql(r.ast[0]))
        expect(r2.errors).toHaveLength(0)
        expect(r2.ast[0].type).toBe(r.ast[0].type)
      })
    }
  })

  describe("CONVERT PARTITION permissions (Enterprise #956) — round-trip", () => {
    const queries = [
      "GRANT CONVERT PARTITION TO PARQUET ON tab TO testUser",
      "GRANT CONVERT PARTITION TO NATIVE ON tab TO testUser",
      "REVOKE CONVERT PARTITION TO PARQUET ON tab FROM testUser",
      "ALTER TABLE tab CONVERT PARTITION TO PARQUET WHERE ts > 0",
      "ALTER TABLE tab CONVERT PARTITION TO NATIVE WHERE ts > 0",
      "alter table test convert partition to parquet where ts > 0",
      "alter table test convert partition to native where ts > 0",
    ]
    for (const query of queries) {
      it(`round-trips: ${query.slice(0, 64)}`, () => {
        const r = parseToAst(query)
        expect(r.errors, JSON.stringify(r.errors)).toHaveLength(0)
        const r2 = parseToAst(toSql(r.ast[0]))
        expect(r2.errors).toHaveLength(0)
        expect(r2.ast[0].type).toBe(r.ast[0].type)
      })
    }
  })

  describe("posting index (QuestDB #6861) — round-trip", () => {
    const queries = [
      "create table x (t TIMESTAMP, x SYMBOL index type posting) timestamp(t)",
      "create table x (t TIMESTAMP, x SYMBOL index type bitmap) timestamp(t)",
      "create table x (t TIMESTAMP, x SYMBOL index type bitmap capacity 64) timestamp(t)",
      "create table x (t TIMESTAMP, x SYMBOL index type posting delta) timestamp(t)",
      "create table x (t TIMESTAMP, x SYMBOL index type posting ef) timestamp(t)",
      "create table x (t TIMESTAMP, p DOUBLE, x SYMBOL index include (p)) timestamp(t)",
      "create table x (t TIMESTAMP, p DOUBLE, x SYMBOL index type posting include (p)) timestamp(t)",
      "create table x (t TIMESTAMP, p DOUBLE, x SYMBOL index type posting ef include (p)) timestamp(t)",
      "create table x (t TIMESTAMP, x SYMBOL), index(x type posting delta) timestamp(t)",
      "create table x (t TIMESTAMP, x SYMBOL), index(x type posting ef) timestamp(t)",
      "CREATE TABLE tab (s SYMBOL INDEX TYPE POSTING, ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY",
      "CREATE TABLE tab (s SYMBOL INDEX TYPE POSTING DELTA, ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY",
      "CREATE TABLE tab (s SYMBOL INDEX TYPE POSTING EF, ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY",
      "create table tab (s symbol index type posting, ts timestamp) timestamp(ts)",
      "create table tab (s symbol index type bitmap, ts timestamp) timestamp(ts)",
      "CREATE TABLE tab (ts TIMESTAMP, s SYMBOL INDEX TYPE POSTING INCLUDE (v), v DOUBLE) TIMESTAMP(ts) PARTITION BY DAY",
      'CREATE TABLE tab (ts TIMESTAMP, s SYMBOL INDEX TYPE POSTING INCLUDE ("v"), v DOUBLE) TIMESTAMP(ts) PARTITION BY DAY',
      "CREATE TABLE t (ts TIMESTAMP, s SYMBOL INDEX TYPE POSTING) TIMESTAMP(ts) PARTITION BY DAY BYPASS WAL",
      "CREATE TABLE t (ts TIMESTAMP, s SYMBOL INDEX TYPE POSTING) TIMESTAMP(ts) PARTITION BY DAY WAL",
      "CREATE TABLE tab (s SYMBOL, ts TIMESTAMP), INDEX(s TYPE POSTING) TIMESTAMP(ts) PARTITION BY DAY",
    ]
    for (const query of queries) {
      it(`round-trips: ${query.slice(0, 64)}`, () => {
        const r = parseToAst(query)
        expect(r.errors, JSON.stringify(r.errors)).toHaveLength(0)
        const r2 = parseToAst(toSql(r.ast[0]))
        expect(r2.errors).toHaveLength(0)
        expect(r2.ast[0].type).toBe(r.ast[0].type)
      })
    }
  })

  describe("dynamic WINDOW JOIN bound (QuestDB #6859) — round-trip", () => {
    const queries = [
      "SELECT t.sym, t.price, t.ts, sum(p.price) AS window_price FROM trades t WINDOW JOIN prices p RANGE BETWEEN t.price::long minutes PRECEDING AND 1 minute FOLLOWING INCLUDE PREVAILING ORDER BY t.ts;",
      "SELECT t.sym, t.price, t.ts, sum(p.price) AS window_price FROM trades t WINDOW JOIN prices p RANGE BETWEEN t.price::long minutes PRECEDING AND 1 minute FOLLOWING EXCLUDE PREVAILING ORDER BY t.ts;",
      "SELECT t.sym, t.price, t.ts, sum(p.price) AS window_price FROM trades t WINDOW JOIN prices p RANGE BETWEEN t.price::long PRECEDING AND 60_000_000 FOLLOWING INCLUDE PREVAILING ORDER BY t.ts;",
      "SELECT t.sym, t.price, t.ts, sum(p.price) AS window_price FROM trades t WINDOW JOIN prices p RANGE BETWEEN t.price::long PRECEDING AND 60_000_000 FOLLOWING EXCLUDE PREVAILING ORDER BY t.ts;",
      "SELECT t.sym, t.price, t.ts, sum(p.price) AS window_price FROM trades t WINDOW JOIN prices p RANGE BETWEEN 1 minute PRECEDING AND t.price::long seconds FOLLOWING INCLUDE PREVAILING ORDER BY t.ts;",
      "SELECT t.sym, t.price, t.ts, sum(p.price) AS window_price FROM trades t WINDOW JOIN prices p RANGE BETWEEN 1 minute PRECEDING AND t.price::long seconds FOLLOWING EXCLUDE PREVAILING ORDER BY t.ts;",
      "SELECT t.sym, t.price, t.ts, sum(p.price) AS window_price FROM trades t WINDOW JOIN prices p RANGE BETWEEN price::long seconds PRECEDING AND 1 minute FOLLOWING INCLUDE PREVAILING ORDER BY t.ts;",
      "SELECT t.sym, t.price, t.ts, sum(p.price) AS window_price FROM trades t WINDOW JOIN prices p RANGE BETWEEN price::long seconds PRECEDING AND 1 minute FOLLOWING EXCLUDE PREVAILING ORDER BY t.ts;",
      "SELECT m.ts, m.lo_bound, m.hi_bound, sum(s.val) AS agg FROM master m WINDOW JOIN slave s RANGE BETWEEN lo_bound minutes PRECEDING AND hi_bound minutes FOLLOWING EXCLUDE PREVAILING ORDER BY m.ts",
      "SELECT m.ts, m.lo_bound, m.hi_bound, sum(s.val) AS agg FROM master m WINDOW JOIN slave s RANGE BETWEEN lo_bound minutes PRECEDING AND hi_bound minutes FOLLOWING INCLUDE PREVAILING ORDER BY m.ts",
      "SELECT m.ts, sum(s.val) AS agg FROM master m WINDOW JOIN slave s RANGE BETWEEN bound minutes PRECEDING AND 0 seconds FOLLOWING EXCLUDE PREVAILING ORDER BY m.ts",
      "SELECT m.ts, sum(s.val) AS agg FROM (SELECT * FROM master LIMIT 4) m WINDOW JOIN slave s RANGE BETWEEN bound minutes PRECEDING AND 0 seconds FOLLOWING EXCLUDE PREVAILING ORDER BY m.ts",
    ]
    for (const query of queries) {
      it(`round-trips: ${query.slice(0, 64)}`, () => {
        const r = parseToAst(query)
        expect(r.errors, JSON.stringify(r.errors)).toHaveLength(0)
        const r2 = parseToAst(toSql(r.ast[0]))
        expect(r2.errors).toHaveLength(0)
        expect(r2.ast[0].type).toBe(r.ast[0].type)
      })
    }
  })

  describe("multi-RHS HORIZON JOIN (QuestDB #6881) — round-trip", () => {
    const queries = [
      "SELECT avg(b.bid) AS avg_bid, avg(a.ask) AS avg_ask FROM trades AS t HORIZON JOIN bids AS b ON (t.sym = b.sym) HORIZON JOIN asks AS a ON (t.sym = a.sym) LIST (-1s, 0s, 1s) AS h",
      "SELECT avg(b.bid) AS avg_bid, avg(a.ask) AS avg_ask FROM trades AS t HORIZON JOIN bids AS b HORIZON JOIN asks AS a LIST (0s) AS h",
      "SELECT avg(b.bid) AS avg_bid, avg(a.ask) AS avg_ask FROM trades AS t HORIZON JOIN bids AS b ON (t.sym = b.sym) HORIZON JOIN asks AS a ON (t.sym = a.sym) RANGE FROM -1s TO 1s STEP 1s AS h",
      "SELECT avg(b.arr[1]), avg(a.ask), sum(t.qty) FROM trades AS t HORIZON JOIN bids AS b ON (t.sym = b.sym) HORIZON JOIN asks AS a ON (t.sym = a.sym) LIST (0) AS h",
      "SELECT avg(b.bid) AS avg_bid, avg(a.ask) AS avg_ask FROM trades AS t HORIZON JOIN bids AS b ON (t.sym = b.sym) HORIZON JOIN asks AS a ON (t.sym = a.sym) LIST (0) AS h",
      "EXPLAIN SELECT avg(b.bid) AS avg_bid, avg(a.ask) AS avg_ask FROM trades AS t HORIZON JOIN bids AS b ON (t.sym = b.sym) HORIZON JOIN asks AS a ON (t.sym = a.sym) LIST (0) AS h",
      "SELECT avg(b.bid + a.ask) AS avg_spread, avg(b.bid) AS avg_bid FROM trades AS t HORIZON JOIN bids AS b ON (t.sym = b.sym) HORIZON JOIN asks AS a ON (t.sym = a.sym) LIST (0) AS h",
      "SELECT avg(p.price) AS avg_price, avg(f.fee) AS avg_fee FROM trades AS t HORIZON JOIN prices AS p ON (t.sym = p.sym) HORIZON JOIN fees AS f ON (t.exchange = f.exchange) LIST (0) AS h",
      "SELECT min(h.timestamp), max(h.timestamp), avg(b.bid) AS avg_bid FROM trades AS t HORIZON JOIN bids AS b ON (t.sym = b.sym) HORIZON JOIN asks AS a ON (t.sym = a.sym) LIST (0) AS h",
      "SELECT avg(b.bid) AS avg_bid, avg(a.ask) AS avg_ask FROM (SELECT * FROM trades LIMIT 2) AS t HORIZON JOIN bids AS b ON (t.sym = b.sym) HORIZON JOIN asks AS a ON (t.sym = a.sym) LIST (0) AS h",
      "SELECT avg(b.bid) AS avg_bid, avg(a.ask) AS avg_ask FROM (SELECT * FROM trades LIMIT 2) AS t HORIZON JOIN bids AS b HORIZON JOIN asks AS a LIST (0) AS h",
      "SELECT avg(p.price) AS avg_price, avg(r.rate) AS avg_rate FROM trades AS t HORIZON JOIN prices AS p ON (t.sym = p.sym) HORIZON JOIN rates AS r LIST (0) AS h",
    ]
    for (const query of queries) {
      it(`round-trips: ${query.slice(0, 64)}`, () => {
        const r = parseToAst(query)
        expect(r.errors, JSON.stringify(r.errors)).toHaveLength(0)
        const r2 = parseToAst(toSql(r.ast[0]))
        expect(r2.errors).toHaveLength(0)
        expect(r2.ast[0].type).toBe(r.ast[0].type)
      })
    }
  })
})

describe("Docs gaps (2026-09): memory limits, outer joins, unnest joins, fill prev column, parquet bloom filters, live view owner", () => {
  const roundtrip = (sql: string) => {
    const result = parseToAst(sql)
    expect(result.errors).toHaveLength(0)
    const regenerated = toSql(result.ast[0])
    const reparsed = parseToAst(regenerated)
    expect(reparsed.errors).toHaveLength(0)
    expect(toSql(reparsed.ast[0])).toBe(regenerated)
    return { ast: result.ast[0], regenerated }
  }

  describe("SET MEMORY LIMIT", () => {
    it.each([
      ["ALTER USER john SET MEMORY LIMIT 512M", "512M"],
      ["ALTER USER tenant_a SET MEMORY LIMIT 1G", "1G"],
      ["ALTER USER john SET MEMORY LIMIT 0", "0"],
      ["ALTER USER john SET MEMORY LIMIT UNLIMITED", "UNLIMITED"],
    ])("parses %s", (sql, limit) => {
      const { ast } = roundtrip(sql)
      expect(ast.type).toBe("alterUser")
      if (ast.type === "alterUser") {
        expect(ast.action).toEqual({ actionType: "setMemoryLimit", limit })
      }
    })

    it("parses ALTER SERVICE ACCOUNT ... SET MEMORY LIMIT", () => {
      const { ast, regenerated } = roundtrip(
        "ALTER SERVICE ACCOUNT client_app SET MEMORY LIMIT 1G",
      )
      expect(ast.type).toBe("alterServiceAccount")
      expect(regenerated).toBe(
        "ALTER SERVICE ACCOUNT client_app SET MEMORY LIMIT 1G",
      )
    })

    it("parses ALTER GROUP ... SET MEMORY LIMIT and keeps alias actions", () => {
      const { ast } = roundtrip(
        "ALTER GROUP analysts SET MEMORY LIMIT UNLIMITED",
      )
      if (ast.type === "alterGroup") {
        expect(ast.action).toBe("setMemoryLimit")
        expect(ast.memoryLimit).toBe("UNLIMITED")
      }
      const alias = roundtrip("ALTER GROUP analysts WITH EXTERNAL ALIAS 'ext'")
      if (alias.ast.type === "alterGroup") {
        expect(alias.ast.action).toBe("setAlias")
        expect(alias.ast.externalAlias).toBe("ext")
      }
    })
  })

  describe("RIGHT and FULL OUTER JOIN", () => {
    it.each([
      ["SELECT * FROM a RIGHT JOIN b ON a.x = b.x", "right", false],
      ["SELECT * FROM a RIGHT OUTER JOIN b ON a.x = b.x", "right", true],
      ["SELECT * FROM a FULL JOIN b ON a.x = b.x", "full", false],
      ["SELECT * FROM a FULL OUTER JOIN b ON a.x = b.x", "full", true],
    ])("parses %s", (sql, joinType, outer) => {
      const { ast, regenerated } = roundtrip(sql)
      if (ast.type === "select") {
        const join = ast.from?.[0].joins?.[0]
        expect(join?.joinType).toBe(joinType)
        expect(!!join?.outer).toBe(outer)
      }
      expect(regenerated).toBe(sql)
    })

    it("parses the docs FULL OUTER JOIN with CTEs", () => {
      roundtrip(
        "WITH may_trades AS (SELECT symbol, COUNT(*) AS may_total FROM trades WHERE timestamp IN '2024-05'), june_trades AS (SELECT symbol, COUNT(*) AS june_total FROM trades WHERE timestamp IN '2024-06') SELECT COALESCE(may_trades.symbol, june_trades.symbol) AS symbol, may_total, june_total FROM may_trades FULL OUTER JOIN june_trades ON may_trades.symbol = june_trades.symbol",
      )
    })
  })

  describe("UNNEST after JOIN", () => {
    it("parses CROSS JOIN UNNEST with a column alias list", () => {
      const { ast } = roundtrip(
        "SELECT t.symbol, u.vol FROM market_data t CROSS JOIN UNNEST(t.asks[2]) u(vol) WHERE t.symbol = 'EURUSD'",
      )
      if (ast.type === "select") {
        const join = ast.from?.[0].joins?.[0]
        expect(join?.joinType).toBe("cross")
        expect(join?.table.alias).toBe("u")
        expect(join?.table.columnAliases).toEqual(["vol"])
        expect((join?.table.table as { type: string }).type).toBe("unnest")
      }
    })

    it("still parses plain JOIN with a table", () => {
      const { ast } = roundtrip("SELECT * FROM a JOIN b ON a.x = b.x")
      if (ast.type === "select") {
        expect(ast.from?.[0].joins?.[0].table.table).toEqual({
          type: "qualifiedName",
          parts: ["b"],
        })
      }
    })
  })

  describe("FILL with a column reference", () => {
    it("parses FILL(PREV(other_column), PREV)", () => {
      const { ast, regenerated } = roundtrip(
        "SELECT timestamp, symbol, avg(bid_price) AS bid_price, avg(ask_price) AS ask_price FROM core_price WHERE symbol = 'EURUSD' SAMPLE BY 100T FILL(PREV(ask_price), PREV)",
      )
      if (ast.type === "select") {
        expect(ast.sampleBy?.fill).toEqual(["PREV(ask_price)", "PREV"])
      }
      expect(regenerated).toContain("FILL(PREV(ask_price), PREV)")
    })
  })

  describe("CONVERT PARTITION ... WITH options", () => {
    it("parses bloom filter options after WHERE", () => {
      const sql =
        "ALTER TABLE trades CONVERT PARTITION TO PARQUET WHERE timestamp < '2025-08-31' WITH (bloom_filter_columns = 'symbol,side', bloom_filter_fpp = 0.01)"
      const { ast, regenerated } = roundtrip(sql)
      if (
        ast.type === "alterTable" &&
        ast.action.actionType === "convertPartition"
      ) {
        expect(ast.action.withParams?.map((p) => p.name)).toEqual([
          "bloom_filter_columns",
          "bloom_filter_fpp",
        ])
        expect(ast.action.where).toBeDefined()
      }
      expect(regenerated).toBe(sql)
    })

    it("parses WITH options without WHERE", () => {
      roundtrip(
        "ALTER TABLE trades CONVERT PARTITION TO PARQUET WITH (bloom_filter_columns = 'symbol')",
      )
    })
  })

  describe("CREATE LIVE VIEW ... OWNED BY", () => {
    it("parses OWNED BY after a bare SELECT query", () => {
      const { ast, regenerated } = roundtrip(
        "CREATE LIVE VIEW trades_ma FLUSH EVERY 1s START FROM NOW AS SELECT timestamp, symbol, avg(price) OVER (PARTITION BY symbol ORDER BY timestamp ROWS 300 PRECEDING) AS moving_avg FROM trades OWNED BY analysts",
      )
      if (ast.type === "createLiveView") {
        expect(ast.ownedBy).toBe("analysts")
        expect(ast.query.from?.[0].alias).toBeUndefined()
      }
      expect(regenerated.endsWith("OWNED BY analysts")).toBe(true)
    })

    it("parses OWNED BY after a parenthesized query", () => {
      const { ast } = roundtrip(
        "CREATE LIVE VIEW v FLUSH EVERY 1s AS (SELECT ts FROM trades) OWNED BY 'ops team'",
      )
      if (ast.type === "createLiveView") expect(ast.ownedBy).toBe("ops team")
    })
  })
})

describe("SUBSAMPLE clause (questdb/questdb#7013)", () => {
  const roundtrip = (sql: string) => {
    const result = parseToAst(sql)
    expect(result.errors).toHaveLength(0)
    const regenerated = toSql(result.ast[0])
    const reparsed = parseToAst(regenerated)
    expect(reparsed.errors).toHaveLength(0)
    expect(toSql(reparsed.ast[0])).toBe(regenerated)
    return { ast: result.ast[0], regenerated }
  }

  const subsampleOf = (ast: AST.Statement): AST.SubsampleClause => {
    expect(ast.type).toBe("select")
    const clause = (ast as AST.SelectStatement).subsample
    expect(clause).toBeDefined()
    return clause!
  }

  it.each([
    ["SELECT * FROM sensors SUBSAMPLE uniform(500)", "uniform", 1],
    ["SELECT * FROM sensors SUBSAMPLE cadence(10)", "cadence", 1],
    ["SELECT * FROM sensors SUBSAMPLE cadence(10, 42)", "cadence", 2],
    ["SELECT * FROM sensors SUBSAMPLE cadence(10, NULL)", "cadence", 2],
    ["SELECT ts, price FROM trades SUBSAMPLE m4(price, 4000)", "m4", 2],
    ["SELECT ts, price FROM trades SUBSAMPLE minmax(price, 2000)", "minmax", 2],
    ["SELECT ts, price FROM trades SUBSAMPLE lttb(price, 2000)", "lttb", 2],
    [
      "SELECT ts, price FROM trades SUBSAMPLE lttb(price, 2000, '1h')",
      "lttb",
      3,
    ],
    [
      "SELECT ts, temperature FROM sensors SUBSAMPLE sdt(temperature, 0.5)",
      "sdt",
      2,
    ],
  ])("parses and round-trips %s", (sql, method, argCount) => {
    const { ast, regenerated } = roundtrip(sql)
    const clause = subsampleOf(ast)
    expect(clause.type).toBe("subsample")
    expect(clause.method).toBe(method)
    expect(clause.args).toHaveLength(argCount)
    expect(regenerated).toBe(sql)
  })

  it("keeps the method name case as written", () => {
    const { ast, regenerated } = roundtrip(
      "SELECT * FROM trades SUBSAMPLE LTTB(price, 2000)",
    )
    expect(subsampleOf(ast).method).toBe("LTTB")
    expect(regenerated).toBe("SELECT * FROM trades SUBSAMPLE LTTB(price, 2000)")
  })

  it("accepts any method name and leaves validation to the server", () => {
    const { ast } = roundtrip("SELECT * FROM trades SUBSAMPLE whatever(1)")
    expect(subsampleOf(ast).method).toBe("whatever")
  })

  it("sits after WHERE, and before ORDER BY and LIMIT", () => {
    const { ast, regenerated } = roundtrip(
      "SELECT ts, price FROM trades WHERE ts IN '2024-06' SUBSAMPLE m4(price, 4000) ORDER BY ts DESC LIMIT 100",
    )
    expect(regenerated).toBe(
      "SELECT ts, price FROM trades WHERE ts IN '2024-06' SUBSAMPLE m4(price, 4000) ORDER BY ts DESC LIMIT 100",
    )
    if (ast.type === "select") {
      expect(ast.where).toBeDefined()
      expect(ast.orderBy).toHaveLength(1)
      expect(ast.limit).toBeDefined()
    }
  })

  it("follows SAMPLE BY and reads the projected alias", () => {
    const { ast } = roundtrip(
      "SELECT ts, avg(price) avg FROM trades SAMPLE BY 1h SUBSAMPLE lttb(avg, 500)",
    )
    if (ast.type === "select") {
      expect(ast.sampleBy).toBeDefined()
      expect(ast.subsample?.args[0]).toMatchObject({
        type: "column",
        name: { type: "qualifiedName", parts: ["avg"] },
      })
    }
  })

  it("follows LATEST ON, GROUP BY and a named WINDOW clause", () => {
    roundtrip(
      "SELECT * FROM trades LATEST ON ts PARTITION BY symbol SUBSAMPLE uniform(10)",
    )
    roundtrip(
      "SELECT symbol, max(price) FROM trades GROUP BY symbol SUBSAMPLE uniform(10)",
    )
    const { ast } = roundtrip(
      "SELECT ts, avg(price) OVER w FROM trades WINDOW w AS (ORDER BY ts) SUBSAMPLE minmax(price, 10)",
    )
    if (ast.type === "select") {
      expect(ast.namedWindows).toHaveLength(1)
      expect(ast.subsample?.method).toBe("minmax")
    }
  })

  it("takes DECLARE variables as arguments", () => {
    const { regenerated } = roundtrip(
      "DECLARE @points := 2000 SELECT price, ts FROM trades SUBSAMPLE lttb(price, @points)",
    )
    expect(regenerated).toBe(
      "DECLARE @points := 2000 SELECT price, ts FROM trades SUBSAMPLE lttb(price, @points)",
    )
  })

  it("parses the parenthesised implicit-select shorthand", () => {
    const { ast, regenerated } = roundtrip(
      "SELECT v, ts FROM (t SUBSAMPLE uniform(4)) x",
    )
    expect(regenerated).toBe("SELECT v, ts FROM (t SUBSAMPLE uniform(4)) AS x")
    if (ast.type === "select") {
      const source = ast.from![0].table
      expect(source.type).toBe("select")
      if (source.type === "select") {
        expect(source.implicit).toBe(true)
        expect(source.subsample?.method).toBe("uniform")
      }
    }
    roundtrip("SELECT v, ts FROM (SELECT * FROM t SUBSAMPLE m4(v, 4))")
  })

  it("composes with CTEs, joins and UNION", () => {
    roundtrip(
      "WITH c AS (SELECT * FROM trades SUBSAMPLE lttb(price, 100)) SELECT * FROM c",
    )
    roundtrip(
      "SELECT t.ts, t.price FROM trades t ASOF JOIN quotes q SUBSAMPLE lttb(price, 100)",
    )
    roundtrip(
      "SELECT * FROM a SUBSAMPLE uniform(10) UNION SELECT * FROM b SUBSAMPLE uniform(10)",
    )
  })

  it("rejects SUBSAMPLE after ORDER BY or LIMIT", () => {
    expect(
      parseToAst("SELECT * FROM trades ORDER BY ts SUBSAMPLE uniform(4)")
        .errors,
    ).not.toHaveLength(0)
    expect(
      parseToAst("SELECT * FROM trades LIMIT 10 SUBSAMPLE uniform(4)").errors,
    ).not.toHaveLength(0)
  })

  it("rejects a duplicate SUBSAMPLE clause and a missing argument list", () => {
    expect(
      parseToAst(
        "SELECT * FROM trades SUBSAMPLE uniform(4) SUBSAMPLE uniform(4)",
      ).errors,
    ).not.toHaveLength(0)
    expect(
      parseToAst("SELECT * FROM trades SUBSAMPLE uniform").errors,
    ).not.toHaveLength(0)
    expect(
      parseToAst("SELECT * FROM trades SUBSAMPLE").errors,
    ).not.toHaveLength(0)
  })

  it("treats subsample as a reserved word, quoted names still work", () => {
    expect(parseToAst("SELECT subsample FROM t").errors).not.toHaveLength(0)
    expect(parseToAst("SELECT * FROM t subsample").errors).not.toHaveLength(0)
    const { regenerated } = roundtrip('SELECT "subsample", ts FROM readings')
    expect(regenerated).toBe('SELECT "subsample", ts FROM readings')
    roundtrip('SELECT * FROM "subsample"')
  })

  it.each([
    "SELECT ts, price, m4(ts, price, 8) OVER (ORDER BY ts) AS keep FROM trades",
    "SELECT ts, minmax(ts, price, 8) OVER (ORDER BY ts) keep FROM trades",
    "SELECT ts, lttb(ts, price, 2000, '1h') OVER (ORDER BY ts) keep FROM trades",
    "SELECT ts, sdt(ts, value, 0.5) OVER (PARTITION BY sensor ORDER BY ts) AS keep FROM readings",
    "SELECT uniform(500) OVER (ORDER BY ts), cadence(10, 42) OVER (ORDER BY ts) FROM t",
  ])("still parses the method as a window function: %s", (sql) => {
    const { ast } = roundtrip(sql)
    if (ast.type === "select") {
      expect(ast.subsample).toBeUndefined()
      const windowed = ast.columns.find(
        (c) =>
          c.type === "selectItem" &&
          c.expression.type === "function" &&
          c.expression.over !== undefined,
      )
      expect(windowed).toBeDefined()
    }
  })

  it("still accepts the method names as identifiers", () => {
    roundtrip("SELECT uniform, cadence, m4, minmax, lttb, sdt FROM t")
    roundtrip("SELECT * FROM lttb")
  })
})
