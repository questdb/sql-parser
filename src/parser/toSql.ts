// =============================================================================
// AST to SQL Serializer
// =============================================================================

import * as AST from "./ast"
import { keywords } from "../grammar/keywords"
import { constants } from "../grammar/constants"
import {
  CLAUSE_IDENTIFIER_KEYWORD_NAMES,
  IDENTIFIER_KEYWORD_NAMES,
} from "./tokens"

function toPascalCase(str: string): string {
  if (str.includes("_")) {
    return str
      .split("_")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
      .join("")
  }
  return str.charAt(0).toUpperCase() + str.slice(1)
}

const RESERVED_KEYWORDS = new Set(
  [...keywords, ...constants]
    .filter((k) => {
      const name = toPascalCase(k)
      // Clause words stay quoted: usable unquoted, but quoting is clearer.
      return (
        !IDENTIFIER_KEYWORD_NAMES.has(name) ||
        CLAUSE_IDENTIFIER_KEYWORD_NAMES.has(name)
      )
    })
    .map((k) => k.toLowerCase()),
)

function formatTimeUnit(value: number, unit: string): string {
  return `${value} ${value === 1 ? unit.replace(/S$/, "") : unit}`
}

export function toSql(node: AST.Statement | AST.Statement[]): string {
  if (Array.isArray(node)) {
    return node.map((s) => statementToSql(s)).join(";\n")
  }
  return statementToSql(node)
}

function statementToSql(stmt: AST.Statement): string {
  switch (stmt.type) {
    case "select":
      return selectToSql(stmt)
    case "insert":
      return insertToSql(stmt)
    case "update":
      return updateToSql(stmt)
    case "createTable":
      return createTableToSql(stmt)
    case "createView":
      return createViewToSql(stmt)
    case "createLiveView":
      return createLiveViewToSql(stmt)
    case "alterTable":
      return alterTableToSql(stmt)
    case "alterView":
      return alterViewToSql(stmt)
    case "alterLiveView":
      return alterLiveViewToSql(stmt)
    case "dropTable":
      return dropTableToSql(stmt)
    case "dropView":
      return dropViewToSql(stmt)
    case "dropLiveView":
      return dropLiveViewToSql(stmt)
    case "truncateTable":
      return truncateTableToSql(stmt)
    case "renameTable":
      return renameTableToSql(stmt)
    case "show":
      return showToSql(stmt)
    case "explain":
      return explainToSql(stmt)
    case "pivot":
      return pivotToSql(stmt)
    case "createMaterializedView":
      return createMaterializedViewToSql(stmt)
    case "createRemoteTable":
      return createRemoteTableToSql(stmt)
    case "alterMaterializedView":
      return alterMaterializedViewToSql(stmt)
    case "dropMaterializedView":
      return dropMaterializedViewToSql(stmt)
    case "refreshMaterializedView":
      return refreshMaterializedViewToSql(stmt)
    // DeclareStatement removed - DECLARE is now a clause within SelectStatement
    case "createUser":
      return createUserToSql(stmt)
    case "createGroup":
      return createGroupToSql(stmt)
    case "createServiceAccount":
      return createServiceAccountToSql(stmt)
    case "alterUser":
      return alterUserToSql(stmt)
    case "alterServiceAccount":
      return alterServiceAccountToSql(stmt)
    case "dropUser":
      return dropUserToSql(stmt)
    case "dropGroup":
      return dropGroupToSql(stmt)
    case "dropServiceAccount":
      return dropServiceAccountToSql(stmt)
    case "addUser":
      return addUserToSql(stmt)
    case "removeUser":
      return removeUserToSql(stmt)
    case "assumeServiceAccount":
      return `ASSUME SERVICE ACCOUNT ${qualifiedNameToSql(stmt.account)}`
    case "exitServiceAccount":
      return stmt.account
        ? `EXIT SERVICE ACCOUNT ${qualifiedNameToSql(stmt.account)}`
        : "EXIT SERVICE ACCOUNT"
    case "grant":
      return grantToSql(stmt)
    case "revoke":
      return revokeToSql(stmt)
    case "grantAssumeServiceAccount":
      return grantAssumeToSql(stmt)
    case "revokeAssumeServiceAccount":
      return revokeAssumeToSql(stmt)
    case "cancelQuery":
      return `CANCEL QUERY ${escapeString(stmt.queryId)}`
    case "checkpoint":
      return `CHECKPOINT ${stmt.action === "create" ? "CREATE" : "RELEASE"}`
    case "snapshot":
      return `SNAPSHOT ${stmt.action === "prepare" ? "PREPARE" : "COMPLETE"}`
    case "vacuumTable":
      return vacuumTableToSql(stmt)
    case "resumeWal":
      return resumeWalToSql(stmt)
    case "setType":
      return setTypeToSql(stmt)
    case "set":
      return ["SET", ...stmt.args].join(" ").replace(/ ,/g, ",")
    case "transaction":
      return (
        stmt.action.toUpperCase() + (stmt.transaction ? " TRANSACTION" : "")
      )
    case "deallocate":
      return `DEALLOCATE ${stmt.name}`
    case "pgNoOp":
      return `${stmt.keyword.toUpperCase()} ${stmt.argument}`
    case "reindexTable":
      return reindexTableToSql(stmt)
    case "copyCancel":
      return `COPY ${escapeString(stmt.id)} CANCEL`
    case "copyPermissions":
      return `COPY PERMISSIONS FROM ${qualifiedNameToSql(stmt.from)} TO ${qualifiedNameToSql(stmt.to)}`
    case "copyFrom":
      return copyFromToSql(stmt)
    case "copyTo":
      return copyToToSql(stmt)
    case "backup":
      return backupToSql(stmt)
    case "restoreTable":
      return restoreTableToSql(stmt)
    case "switch":
      return switchToSql(stmt)
    case "alterGroup":
      return alterGroupToSql(stmt)
    case "compileView":
      return `COMPILE VIEW ${qualifiedNameToSql(stmt.view)}`
    case "createResourceGroup":
    case "alterResourceGroup":
    case "dropResourceGroup":
      return resourceGroupToSql(stmt)
    default:
      throw new Error(
        `Unknown statement type: ${(stmt as { type: string }).type}`,
      )
  }
}

// =============================================================================
// SELECT
// =============================================================================

function selectToSql(stmt: AST.SelectStatement): string {
  const parts: string[] = []

  // DECLARE clause
  if (stmt.declare) {
    parts.push(declareClauseToSql(stmt.declare))
  }

  // WITH clause (CTEs)
  if (stmt.with && stmt.with.length > 0) {
    parts.push("WITH")
    const ctes = stmt.with.map(
      (cte) => `${escapeIdentifier(cte.name)} AS (${selectToSql(cte.query)})`,
    )
    parts.push(ctes.join(", "))
  }

  // Implicit SELECT: emit only the FROM table and clauses, no SELECT * FROM
  if (stmt.implicit && stmt.from && stmt.from.length > 0) {
    parts.push(stmt.from.map(tableRefToSql).join(", "))
  } else {
    parts.push("SELECT")

    if (stmt.distinct) {
      parts.push("DISTINCT")
    }

    // Columns
    parts.push(selectListToSql(stmt.columns))

    // FROM
    if (stmt.from && stmt.from.length > 0) {
      parts.push("FROM")
      parts.push(stmt.from.map(tableRefToSql).join(", "))
    }
  }

  // deprecated LATEST BY: right after the table (server order)
  if (stmt.latestOn && !stmt.latestOn.timestamp) {
    parts.push(latestOnToSql(stmt.latestOn))
  }

  // WHERE
  if (stmt.where) {
    parts.push("WHERE")
    parts.push(expressionToSql(stmt.where))
  }

  // LATEST ON (server order: after WHERE, before PIVOT / SAMPLE BY)
  if (stmt.latestOn?.timestamp) {
    parts.push(latestOnToSql(stmt.latestOn))
  }

  // PIVOT written before SAMPLE BY / GROUP BY
  if (stmt.pivot && stmt.pivotBeforeGroupBy) {
    parts.push(pivotClauseToSql(stmt.pivot))
  }

  // SAMPLE BY (QuestDB)
  if (stmt.sampleBy) {
    parts.push("SAMPLE BY")
    parts.push(stmt.sampleBy.duration)
    if (stmt.sampleBy.groupingSets) {
      parts.push(groupingSetsToSql(stmt.sampleBy.groupingSets))
    }
    // FROM/TO (must come before FILL and ALIGN TO per Java order)
    if (stmt.sampleBy.from) {
      parts.push("FROM")
      parts.push(expressionToSql(stmt.sampleBy.from))
    }
    if (stmt.sampleBy.to) {
      parts.push("TO")
      parts.push(expressionToSql(stmt.sampleBy.to))
    }
    // FILL
    if (stmt.sampleBy.fill && stmt.sampleBy.fill.length > 0) {
      parts.push(`FILL(${stmt.sampleBy.fill.join(", ")})`)
    }
    // ALIGN TO
    if (stmt.sampleBy.alignTo) {
      parts.push("ALIGN TO")
      if (stmt.sampleBy.alignTo.mode === "firstObservation") {
        parts.push("FIRST OBSERVATION")
      } else {
        parts.push("CALENDAR")
        const align = stmt.sampleBy.alignTo
        if (align.timeZoneExpression) {
          parts.push("TIME ZONE")
          parts.push(expressionToSql(align.timeZoneExpression))
        } else if (align.timeZone) {
          parts.push("TIME ZONE")
          parts.push(escapeString(align.timeZone))
        }
        if (align.offsetExpression) {
          parts.push("WITH OFFSET")
          parts.push(expressionToSql(align.offsetExpression))
        } else if (align.offset) {
          parts.push("WITH OFFSET")
          parts.push(escapeString(align.offset))
        }
      }
    }
  }

  // GROUP BY [plain keys][, ROLLUP(...) | CUBE(...) | GROUPING SETS (...)]
  const groupByItems = (stmt.groupBy ?? []).map(expressionToSql)
  if (stmt.groupingSets) {
    groupByItems.push(groupingSetsToSql(stmt.groupingSets))
  }
  if (groupByItems.length > 0) {
    parts.push("GROUP BY")
    parts.push(groupByItems.join(", "))
  }

  // PIVOT (inline pivot clause in SELECT)
  if (stmt.pivot && !stmt.pivotBeforeGroupBy) {
    parts.push(pivotClauseToSql(stmt.pivot))
  }

  // WINDOW w AS (...) [, w2 AS (...)]
  if (stmt.namedWindows && stmt.namedWindows.length > 0) {
    parts.push("WINDOW")
    parts.push(stmt.namedWindows.map(namedWindowToSql).join(", "))
  }

  // SUBSAMPLE method(args)
  if (stmt.subsample) {
    const args = stmt.subsample.args.map(expressionToSql).join(", ")
    parts.push(`SUBSAMPLE ${escapeIdentifier(stmt.subsample.method)}(${args})`)
  }

  // ORDER BY
  if (stmt.orderBy && stmt.orderBy.length > 0) {
    parts.push("ORDER BY")
    parts.push(stmt.orderBy.map(orderByItemToSql).join(", "))
  }

  // LIMIT
  if (stmt.limit) {
    parts.push("LIMIT")
    if (stmt.limit.upperBound) {
      parts.push(`${expressionToSql(stmt.limit.lowerBound)},`)
      parts.push(expressionToSql(stmt.limit.upperBound))
    } else {
      parts.push(expressionToSql(stmt.limit.lowerBound))
    }
  }

  // Set operations (UNION, EXCEPT, INTERSECT)
  if (stmt.setOperations && stmt.setOperations.length > 0) {
    for (const op of stmt.setOperations) {
      parts.push(op.operator)
      if (op.all) {
        parts.push("ALL")
      }
      parts.push(selectToSql(op.select))
    }
  }

  return parts.join(" ")
}

function selectListToSql(items: AST.SelectItem[]): string {
  return items
    .map((item) => {
      if (item.type === "star") {
        return "*"
      }
      if (item.type === "qualifiedStar") {
        let sql = `${qualifiedNameToSql(item.qualifier)}.*`
        if (item.alias) {
          sql += ` AS ${escapeIdentifier(item.alias)}`
        }
        return sql
      }
      const selectItem = item
      let sql = expressionToSql(selectItem.expression)
      if (selectItem.alias) {
        sql += ` AS ${escapeIdentifier(selectItem.alias)}`
      }
      return sql
    })
    .join(", ")
}

function tableFunctionCallToSql(fn: AST.TableFunctionCall): string {
  const args = fn.args.map((a) => expressionToSql(a)).join(", ")
  return `${fn.name}(${args})`
}

function unnestArgToSql(arg: AST.UnnestArg): string {
  let sql = expressionToSql(arg.expression)
  if (arg.columns && arg.columns.length > 0) {
    const colDefs = arg.columns.map(
      (c) => `${escapeIdentifier(c.name)} ${c.dataType.toUpperCase()}`,
    )
    sql += ` COLUMNS(${colDefs.join(", ")})`
  }
  return sql
}

function unnestSourceToSql(unnest: AST.UnnestSource): string {
  let sql = `UNNEST(${unnest.args.map(unnestArgToSql).join(", ")})`
  if (unnest.withOrdinality) {
    sql += " WITH ORDINALITY"
  }
  return sql
}

function tableRefToSql(ref: AST.TableRef): string {
  let sql: string

  if (!ref.table) {
    sql = ""
  } else if ("type" in ref.table && ref.table.type === "unnest") {
    sql = unnestSourceToSql(ref.table)
  } else if ("type" in ref.table && ref.table.type === "select") {
    sql = `(${selectToSql(ref.table)})`
  } else if ("type" in ref.table && ref.table.type === "tableFunctionCall") {
    sql = tableFunctionCallToSql(ref.table)
  } else if ("type" in ref.table && ref.table.type === "show") {
    sql = `(${showToSql(ref.table)})`
  } else {
    sql = qualifiedNameToSql(ref.table)
  }

  if (ref.lateral) {
    sql = "LATERAL " + sql
  }

  const designation = ref.timestampDesignation
    ? ` TIMESTAMP(${escapeIdentifier(ref.timestampDesignation)})`
    : ""

  if (!ref.timestampAfterAlias) sql += designation

  if (ref.alias) {
    sql += ` AS ${escapeIdentifier(ref.alias)}`
  }

  if (ref.columnAliases && ref.columnAliases.length > 0) {
    sql += `(${ref.columnAliases.map(escapeIdentifier).join(", ")})`
  }

  if (ref.timestampAfterAlias) sql += designation

  if (ref.joins) {
    for (const join of ref.joins) {
      sql += " " + joinToSql(join)
    }
  }

  return sql
}

function joinToSql(join: AST.JoinClause): string {
  const parts: string[] = []

  if (join.joinType) {
    parts.push(join.joinType.toUpperCase())
  }

  if (join.outer) {
    parts.push("OUTER")
  }

  parts.push("JOIN")
  if (join.lateral) {
    parts.push("LATERAL")
  }
  parts.push(tableRefToSql(join.table))

  if (join.on) {
    parts.push("ON")
    parts.push(expressionToSql(join.on))
  }

  if (join.tolerance) {
    parts.push("TOLERANCE")
    parts.push(join.tolerance)
  }

  if (join.range) {
    parts.push("RANGE BETWEEN")
    parts.push(windowJoinBoundToSql(join.range.start))
    parts.push("AND")
    parts.push(windowJoinBoundToSql(join.range.end))
  }

  if (join.prevailing) {
    parts.push(
      join.prevailing === "include"
        ? "INCLUDE PREVAILING"
        : "EXCLUDE PREVAILING",
    )
  }

  if (join.horizonRange) {
    parts.push("RANGE FROM")
    parts.push(join.horizonRange.from)
    parts.push("TO")
    parts.push(join.horizonRange.to)
    parts.push("STEP")
    parts.push(join.horizonRange.step)
  }

  if (join.horizonList) {
    parts.push("LIST (" + join.horizonList.join(", ") + ")")
  }

  if (join.horizonAlias) {
    parts.push("AS")
    parts.push(escapeIdentifier(join.horizonAlias))
  }

  return parts.join(" ")
}

function windowJoinBoundToSql(bound: AST.WindowJoinBound): string {
  if (bound.boundType === "currentRow") {
    if (bound.direction) {
      return `CURRENT ROW ${bound.direction.toUpperCase()}`
    }
    return "CURRENT ROW"
  }
  const dir = bound.direction!.toUpperCase()
  if (bound.boundExpr) {
    const e = expressionToSql(bound.boundExpr)
    return bound.unit ? `${e} ${bound.unit} ${dir}` : `${e} ${dir}`
  }
  return `${bound.duration} ${dir}`
}

function orderByItemToSql(item: AST.OrderByItem): string {
  let sql = expressionToSql(item.expression)
  if (item.direction) {
    sql += ` ${item.direction.toUpperCase()}`
  }
  return sql
}

// =============================================================================
// INSERT
// =============================================================================

function insertToSql(stmt: AST.InsertStatement): string {
  const parts: string[] = []

  // WITH clause (CTEs)
  if (stmt.with && stmt.with.length > 0) {
    parts.push("WITH")
    const ctes = stmt.with.map(
      (cte) => `${escapeIdentifier(cte.name)} AS (${selectToSql(cte.query)})`,
    )
    parts.push(ctes.join(", "))
  }

  if (stmt.atomic) {
    parts.push("INSERT ATOMIC INTO")
  } else if (stmt.batch) {
    let batchClause = `INSERT BATCH ${stmt.batch.size}`
    if (stmt.batch.o3MaxLag) {
      batchClause += ` o3MaxLag ${stmt.batch.o3MaxLag}`
    }
    parts.push(batchClause)
    parts.push("INTO")
  } else {
    parts.push("INSERT INTO")
  }

  parts.push(qualifiedNameToSql(stmt.table))

  if (stmt.columns && stmt.columns.length > 0) {
    parts.push(`(${stmt.columns.map(escapeIdentifier).join(", ")})`)
  }

  if (stmt.values) {
    parts.push("VALUES")
    const valueRows = stmt.values.map(
      (row) => `(${row.map(expressionToSql).join(", ")})`,
    )
    parts.push(valueRows.join(", "))
  }

  if (stmt.select) {
    parts.push(selectToSql(stmt.select))
  }

  return parts.join(" ")
}

// =============================================================================
// UPDATE
// =============================================================================

function updateToSql(stmt: AST.UpdateStatement): string {
  const parts: string[] = []
  if (stmt.with && stmt.with.length > 0) {
    parts.push("WITH")
    const ctes = stmt.with.map(
      (cte) => `${escapeIdentifier(cte.name)} AS (${selectToSql(cte.query)})`,
    )
    parts.push(ctes.join(", "))
  }
  parts.push("UPDATE")
  parts.push(qualifiedNameToSql(stmt.table))
  if (stmt.alias) parts.push(escapeIdentifier(stmt.alias))
  parts.push("SET")

  const setClauses = stmt.set.map(
    (s) => `${escapeIdentifier(s.column)} = ${expressionToSql(s.value)}`,
  )
  parts.push(setClauses.join(", "))

  if (stmt.from) {
    parts.push("FROM")
    parts.push(tableRefToSql(stmt.from))
  }
  if (stmt.joins) {
    for (const join of stmt.joins) {
      parts.push(joinToSql(join))
    }
  }

  if (stmt.where) {
    parts.push("WHERE")
    parts.push(expressionToSql(stmt.where))
  }

  return parts.join(" ")
}

// =============================================================================
// CREATE TABLE
// =============================================================================

function indexTypeToSql(
  t: NonNullable<AST.ColumnDefinition["indexType"]>,
): string {
  switch (t) {
    case "posting":
      return "POSTING"
    case "posting_delta":
      return "POSTING DELTA"
    case "posting_ef":
      return "POSTING EF"
    case "bitmap":
      return "BITMAP"
    case "none":
      return "NONE"
  }
}

// [TYPE (POSTING [DELTA|EF] | BITMAP | NONE)] [INCLUDE(cols)] [CAPACITY n]
function indexOptionsToSql(
  indexType: AST.ColumnDefinition["indexType"],
  include: string[] | undefined,
  capacity: number | undefined,
): string {
  let s = ""
  if (indexType) s += ` TYPE ${indexTypeToSql(indexType)}`
  if (include && include.length > 0) {
    s += ` INCLUDE(${include.map(escapeIdentifier).join(", ")})`
  }
  if (capacity != null) s += ` CAPACITY ${capacity}`
  return s
}

function indexDefToSql(idx: AST.IndexDefinition): string {
  return `INDEX(${qualifiedNameToSql(idx.column)}${indexOptionsToSql(idx.indexType, idx.include, idx.capacity)})`
}

function columnDefToSql(c: AST.ColumnDefinition): string {
  let sql = `${escapeIdentifier(c.name)} ${c.dataType}`
  if (c.symbolCapacity != null) {
    sql += ` CAPACITY ${c.symbolCapacity}`
  }
  if (c.cache === true) {
    sql += " CACHE"
  } else if (c.cache === false) {
    sql += " NOCACHE"
  }
  if (c.indexed) {
    sql += " INDEX"
    sql += indexOptionsToSql(c.indexType, c.indexInclude, c.indexCapacity)
  }
  if (c.parquetConfig) {
    sql += " " + parquetConfigToSql(c.parquetConfig)
  }
  return sql
}

function parquetConfigToSql(config: AST.ParquetConfig): string {
  const parts: string[] = []
  if (config.encoding) {
    parts.push(config.encoding.toLowerCase())
  }
  if (config.compression) {
    let comp = config.compression.toLowerCase()
    if (config.compressionLevel != null) {
      comp += `(${config.compressionLevel})`
    }
    parts.push(comp)
  }
  if (config.bloomFilter) {
    parts.push("bloom_filter")
  }
  return `PARQUET(${parts.join(", ")})`
}

function storagePolicyToSql(sp: AST.StoragePolicy): string {
  const clauses: string[] = []
  if (sp.toParquet) {
    clauses.push(
      `TO PARQUET ${formatTimeUnit(sp.toParquet.value, sp.toParquet.unit)}`,
    )
  }
  if (sp.toRemote) {
    clauses.push(
      `TO REMOTE ${formatTimeUnit(sp.toRemote.value, sp.toRemote.unit)}`,
    )
  }
  if (sp.dropLocal) {
    clauses.push(
      `DROP LOCAL ${formatTimeUnit(sp.dropLocal.value, sp.dropLocal.unit)}`,
    )
  }
  if (sp.dropRemote) {
    clauses.push(
      `DROP REMOTE ${formatTimeUnit(sp.dropRemote.value, sp.dropRemote.unit)}`,
    )
  }
  return `STORAGE POLICY(${clauses.join(", ")})`
}

function createTableToSql(stmt: AST.CreateTableStatement): string {
  const parts: string[] = ["CREATE"]

  if (stmt.atomic) {
    parts.push("ATOMIC")
  } else if (stmt.batch) {
    parts.push(`BATCH ${stmt.batch.size}`)
    if (stmt.batch.o3MaxLag) {
      parts.push(`o3MaxLag ${stmt.batch.o3MaxLag}`)
    }
  }

  parts.push("TABLE")

  if (stmt.ifNotExists) {
    parts.push("IF NOT EXISTS")
  }

  parts.push(qualifiedNameToSql(stmt.table))

  if (stmt.like) {
    parts.push(`(LIKE ${qualifiedNameToSql(stmt.like)})`)
  } else if (stmt.asSelect) {
    let asSql = `AS (${selectToSql(stmt.asSelect)})`
    if (stmt.casts && stmt.casts.length > 0) {
      for (const cast of stmt.casts) {
        let castSql = `${qualifiedNameToSql(cast.column)} AS ${cast.dataType}`
        if (cast.symbolCapacity !== undefined) {
          castSql += ` CAPACITY ${cast.symbolCapacity}`
        }
        if (cast.cache !== undefined) {
          castSql += cast.cache ? " CACHE" : " NOCACHE"
        }
        asSql += `, CAST(${castSql})`
      }
    }
    if (stmt.indexes && stmt.indexes.length > 0) {
      for (const idx of stmt.indexes) {
        asSql += ", " + indexDefToSql(idx)
      }
    }
    parts.push(asSql)
  } else if (stmt.columns) {
    let colSql = `(${stmt.columns.map(columnDefToSql).join(", ")})`
    if (stmt.indexes && stmt.indexes.length > 0) {
      for (const idx of stmt.indexes) {
        colSql += ", " + indexDefToSql(idx)
      }
    }
    parts.push(colSql)
  }

  if (stmt.timestamp) {
    parts.push(`TIMESTAMP(${escapeIdentifier(stmt.timestamp)})`)
  }

  if (stmt.partitionBy) {
    parts.push(`PARTITION BY ${stmt.partitionBy}`)
  }

  if (stmt.ttl) {
    parts.push(`TTL ${formatTimeUnit(stmt.ttl.value, stmt.ttl.unit)}`)
  }

  if (stmt.storagePolicy) {
    parts.push(storagePolicyToSql(stmt.storagePolicy))
  }

  if (stmt.bypassWal) {
    parts.push("BYPASS WAL")
  } else if (stmt.wal) {
    parts.push("WAL")
  }

  if (stmt.tableFormat) {
    parts.push(`FORMAT ${stmt.tableFormat.toUpperCase()}`)
  }

  if (stmt.withParams && stmt.withParams.length > 0) {
    const paramParts = stmt.withParams.map((p) => {
      if (p.value) {
        return `${p.name} = ${expressionToSql(p.value)}`
      }
      return p.name
    })
    parts.push(`WITH ${paramParts.join(", ")}`)
  }

  if (stmt.volume) {
    parts.push(`IN VOLUME ${escapeString(stmt.volume)}`)
  }

  if (stmt.dedupKeys && stmt.dedupKeys.length > 0) {
    parts.push(
      `DEDUP ${(stmt.dedupMode ?? "upsert").toUpperCase()} KEYS(${stmt.dedupKeys.map(escapeIdentifier).join(", ")})`,
    )
  }

  if (stmt.ownedBy) {
    parts.push(`OWNED BY ${escapeIdentifier(stmt.ownedBy)}`)
  }
  if (stmt.replicateTo) parts.push(replicateToSql(stmt.replicateTo))

  return parts.join(" ")
}

// REPLICATE TO (a, b) | REPLICATE TO NONE
function replicateToSql(target: AST.ReplicationTarget): string {
  return `REPLICATE TO ${replicationTargetToSql(target)}`
}

// (a, b) [WITHOUT HA] | NONE
function replicationTargetToSql(target: AST.ReplicationTarget): string {
  if (target.destinations.length === 0) return "NONE"
  const list = `(${target.destinations.map(escapeIdentifier).join(", ")})`
  return target.withoutHa ? `${list} WITHOUT HA` : list
}

function createRemoteTableToSql(stmt: AST.CreateRemoteTableStatement): string {
  const parts: string[] = ["CREATE REMOTE TABLE"]
  if (stmt.ifNotExists) parts.push("IF NOT EXISTS")
  parts.push(qualifiedNameToSql(stmt.table))
  parts.push(`FROM ${escapeIdentifier(stmt.source)}`)
  parts.push(`TABLE ${escapeString(stmt.sourceTable)}`)
  if (stmt.storagePolicy) parts.push(storagePolicyToSql(stmt.storagePolicy))
  if (stmt.ownedBy) parts.push(`OWNED BY ${escapeIdentifier(stmt.ownedBy)}`)
  return parts.join(" ")
}

// =============================================================================
// CREATE/ALTER/DROP VIEW
// =============================================================================

function createViewToSql(stmt: AST.CreateViewStatement): string {
  const parts: string[] = ["CREATE"]
  if (stmt.orReplace) {
    parts.push("OR REPLACE")
  }
  parts.push("VIEW")
  if (stmt.ifNotExists) {
    parts.push("IF NOT EXISTS")
  }
  parts.push(qualifiedNameToSql(stmt.view))
  if (stmt.asParens) {
    parts.push(`AS (${selectToSql(stmt.query)})`)
  } else {
    parts.push(`AS ${selectToSql(stmt.query)}`)
  }
  if (stmt.audit) parts.push("WITH AUDIT")
  if (stmt.ownedBy) parts.push(`OWNED BY ${escapeIdentifier(stmt.ownedBy)}`)
  return parts.join(" ")
}

function alterViewToSql(stmt: AST.AlterViewStatement): string {
  return `ALTER VIEW ${qualifiedNameToSql(stmt.view)} AS (${selectToSql(stmt.query)})`
}

function dropViewToSql(stmt: AST.DropViewStatement): string {
  const parts: string[] = ["DROP VIEW"]
  if (stmt.ifExists) {
    parts.push("IF EXISTS")
  }
  parts.push(qualifiedNameToSql(stmt.view))
  return parts.join(" ")
}

function createLiveViewToSql(stmt: AST.CreateLiveViewStatement): string {
  const parts: string[] = ["CREATE LIVE VIEW"]
  if (stmt.ifNotExists) parts.push("IF NOT EXISTS")
  parts.push(qualifiedNameToSql(stmt.view))
  parts.push(`FLUSH EVERY ${stmt.flushEvery}`)
  if (stmt.inMemory) parts.push(`IN MEMORY ${stmt.inMemory}`)
  if (stmt.partitionBy) parts.push(`PARTITION BY ${stmt.partitionBy}`)
  if (stmt.startFrom) {
    if (stmt.startFrom.kind === "now") parts.push("START FROM NOW")
    else if (stmt.startFrom.kind === "beginning")
      parts.push("START FROM BEGINNING")
    else parts.push(`START FROM ${escapeString(stmt.startFrom.value!)}`)
  }
  parts.push(
    stmt.asParens
      ? `AS (${selectToSql(stmt.query)})`
      : `AS ${selectToSql(stmt.query)}`,
  )
  if (stmt.ownedBy) parts.push(`OWNED BY ${escapeIdentifier(stmt.ownedBy)}`)
  return parts.join(" ")
}

function dropLiveViewToSql(stmt: AST.DropLiveViewStatement): string {
  const parts: string[] = ["DROP LIVE VIEW"]
  if (stmt.ifExists) parts.push("IF EXISTS")
  parts.push(qualifiedNameToSql(stmt.view))
  return parts.join(" ")
}

function alterLiveViewToSql(stmt: AST.AlterLiveViewStatement): string {
  const parts = [`ALTER LIVE VIEW ${qualifiedNameToSql(stmt.view)}`]
  if (stmt.action === "suspendWal") {
    parts.push("SUSPEND WAL")
    if (stmt.code != null || stmt.message) {
      const w: string[] = []
      if (stmt.code != null) {
        w.push(
          typeof stmt.code === "number"
            ? String(stmt.code)
            : escapeString(stmt.code),
        )
      }
      if (stmt.message) w.push(escapeString(stmt.message))
      parts.push(`WITH ${w.join(", ")}`)
    }
  } else {
    parts.push("RESUME WAL")
    if (stmt.fromTxn !== undefined) parts.push(`FROM TXN ${stmt.fromTxn}`)
    else if (stmt.fromTransaction !== undefined) {
      parts.push(`FROM TRANSACTION ${stmt.fromTransaction}`)
    }
  }
  return parts.join(" ")
}

// =============================================================================
// ALTER TABLE
// =============================================================================

function alterTableToSql(stmt: AST.AlterTableStatement): string {
  const parts: string[] = ["ALTER TABLE", qualifiedNameToSql(stmt.table)]

  const action = stmt.action
  switch (action.actionType) {
    case "addColumn": {
      parts.push("ADD COLUMN")
      if (action.ifNotExists) {
        parts.push("IF NOT EXISTS")
      }
      parts.push(
        action.columns
          .map(
            (c, i) =>
              (i > 0 && c.ifNotExists ? "IF NOT EXISTS " : "") +
              columnDefToSql(c),
          )
          .join(", "),
      )
      if (action.ownedBy) {
        parts.push(`OWNED BY ${escapeIdentifier(action.ownedBy)}`)
      }
      break
    }
    case "dropColumn":
      parts.push("DROP COLUMN")
      parts.push(action.columns.map(escapeIdentifier).join(", "))
      break
    case "renameColumn":
      parts.push("RENAME COLUMN")
      parts.push(escapeIdentifier(action.oldName))
      parts.push("TO")
      parts.push(escapeIdentifier(action.newName))
      for (const r of action.additionalRenames ?? []) {
        parts[parts.length - 1] += ","
        parts.push(
          escapeIdentifier(r.oldName),
          "TO",
          escapeIdentifier(r.newName),
        )
      }
      break
    case "alterColumn":
      parts.push("ALTER COLUMN")
      parts.push(escapeIdentifier(action.column))
      if (action.alterType === "type" && action.newType) {
        parts.push("TYPE")
        parts.push(action.newType)
        if (action.capacity !== undefined) {
          parts.push("CAPACITY")
          parts.push(String(action.capacity))
        }
        if (action.cache === true) {
          parts.push("CACHE")
        } else if (action.cache === false) {
          parts.push("NOCACHE")
        }
        if (action.indexed) {
          parts.push(
            "INDEX" +
              indexOptionsToSql(
                action.indexType,
                action.indexInclude,
                action.indexCapacity,
              ),
          )
        }
      } else if (action.alterType === "addIndex") {
        parts.push(
          "ADD INDEX" +
            indexOptionsToSql(
              action.indexType,
              action.indexInclude,
              action.capacity,
            ),
        )
      } else if (action.alterType === "dropIndex") {
        parts.push("DROP INDEX")
      } else if (
        action.alterType === "symbolCapacity" &&
        action.capacity !== undefined
      ) {
        parts.push("SYMBOL CAPACITY")
        parts.push(String(action.capacity))
      } else if (action.alterType === "cache") {
        parts.push("CACHE")
      } else if (action.alterType === "nocache") {
        parts.push("NOCACHE")
      } else if (action.alterType === "setParquet" && action.parquetConfig) {
        parts.push("SET")
        parts.push(parquetConfigToSql(action.parquetConfig))
      }
      break
    case "dropPartition":
      parts.push("DROP PARTITION")
      if (action.partitions && action.partitions.length > 0) {
        parts.push("LIST")
        parts.push(
          action.partitions.map((p: string) => escapeString(p)).join(", "),
        )
      } else if (action.where) {
        parts.push("WHERE")
        parts.push(expressionToSql(action.where))
      }
      break
    case "attachPartition":
      parts.push("ATTACH PARTITION")
      if (action.partitions && action.partitions.length > 0) {
        parts.push("LIST")
        parts.push(
          action.partitions.map((p: string) => escapeString(p)).join(", "),
        )
      }
      break
    case "detachPartition":
      parts.push("DETACH PARTITION")
      if (action.partitions && action.partitions.length > 0) {
        parts.push("LIST")
        parts.push(action.partitions.map((p) => escapeString(p)).join(", "))
      } else if (action.where) {
        parts.push("WHERE")
        parts.push(expressionToSql(action.where))
      }
      break
    case "squashPartitions":
      parts.push("SQUASH PARTITIONS")
      break
    case "forceDropPartition":
      parts.push("FORCE DROP PARTITION LIST")
      parts.push(action.partitions.map((p) => escapeString(p)).join(", "))
      break
    case "forceReindexParquet":
      parts.push("FORCE REINDEX PARQUET")
      if (action.column) {
        parts.push("COLUMN")
        parts.push(escapeIdentifier(action.column))
      }
      if (action.partitions && action.partitions.length > 0) {
        parts.push("PARTITION LIST")
        parts.push(action.partitions.map((p) => escapeString(p)).join(", "))
      }
      break
    case "compactPartition":
      parts.push("COMPACT")
      if (action.mode) {
        parts.push(action.mode.toUpperCase())
      }
      parts.push("PARTITION")
      if (action.partitions && action.partitions.length > 0) {
        parts.push("LIST")
        parts.push(action.partitions.map((p) => escapeString(p)).join(", "))
      } else if (action.where) {
        parts.push("WHERE")
        parts.push(expressionToSql(action.where))
      }
      break
    case "compactCancel":
      parts.push("COMPACT CANCEL")
      break
    case "setParam":
      parts.push("SET PARAM")
      parts.push(
        action.params
          .map((param) =>
            param.value
              ? `${param.name} = ${expressionToSql(param.value)}`
              : param.name,
          )
          .join(", "),
      )
      break
    case "setTtl":
      parts.push("SET TTL")
      parts.push(formatTimeUnit(action.ttl.value, action.ttl.unit))
      break
    case "setTableFormat":
      parts.push(`SET FORMAT ${action.format.toUpperCase()}`)
      break
    case "dedupDisable":
      parts.push("DEDUP DISABLE")
      break
    case "dedupEnable":
      parts.push(
        `DEDUP ENABLE ${(action.dedupMode ?? "upsert").toUpperCase()} KEYS`,
      )
      parts.push(`(${action.keys.map(escapeIdentifier).join(", ")})`)
      break
    case "setTypeWal":
      parts.push("SET TYPE")
      if (action.bypass) parts.push("BYPASS")
      parts.push("WAL")
      break
    case "suspendWal": {
      parts.push("SUSPEND WAL")
      if (action.code != null || action.message) {
        const withParts: string[] = []
        if (action.code != null) {
          withParts.push(
            typeof action.code === "number"
              ? String(action.code)
              : escapeString(action.code),
          )
        }
        if (action.message) withParts.push(escapeString(action.message))
        parts.push(`WITH ${withParts.join(", ")}`)
      }
      break
    }
    case "resumeWal": {
      parts.push("RESUME WAL")
      if (action.fromTxn !== undefined) {
        parts.push(`FROM TXN ${action.fromTxn}`)
      } else if (action.fromTransaction !== undefined) {
        parts.push(`FROM TRANSACTION ${action.fromTransaction}`)
      }
      break
    }
    case "resumeRemote": {
      parts.push("RESUME REMOTE FROM")
      if (action.source !== undefined) {
        parts.push(escapeIdentifier(action.source))
      }
      parts.push(`TABLE ${escapeString(action.sourceTable)}`)
      if (action.atTimestamp !== undefined) {
        parts.push(`AT ${escapeString(action.atTimestamp)}`)
      } else if (action.from === "latest") {
        parts.push("FROM LATEST")
      } else if (action.from === "backup") {
        parts.push("FROM BACKUP")
      }
      break
    }
    case "rebaseWal": {
      parts.push("REBASE WAL")
      if (action.targetDir != null) {
        parts.push(`INTO ${escapeString(action.targetDir)}`)
      }
      break
    }
    case "convertPartition": {
      parts.push("CONVERT PARTITION")
      const list =
        action.partitions && action.partitions.length > 0
          ? "LIST " +
            action.partitions.map((p: string) => escapeString(p)).join(", ")
          : undefined
      if (list && !action.listAfterTarget) parts.push(list)
      parts.push("TO")
      parts.push(action.target)
      if (list && action.listAfterTarget) parts.push(list)
      if (action.where) {
        parts.push("WHERE")
        parts.push(expressionToSql(action.where))
      }
      if (action.withParams && action.withParams.length > 0) {
        const params = action.withParams.map((p) =>
          p.value ? `${p.name} = ${expressionToSql(p.value)}` : p.name,
        )
        parts.push(`WITH (${params.join(", ")})`)
      }
      break
    }
    case "setStoragePolicy":
      parts.push("SET")
      parts.push(storagePolicyToSql(action.policy))
      break
    case "setReplication":
      parts.push(`SET REPLICATION TO ${replicationTargetToSql(action)}`)
      break
    case "dropStoragePolicy":
      parts.push("DROP STORAGE POLICY")
      break
    case "enableStoragePolicy":
      parts.push("ENABLE STORAGE POLICY")
      break
    case "disableStoragePolicy":
      parts.push("DISABLE STORAGE POLICY")
      break
  }

  return parts.join(" ")
}

// =============================================================================
// DROP TABLE
// =============================================================================

function dropTableToSql(stmt: AST.DropTableStatement): string {
  if (stmt.allTables) {
    return "DROP ALL TABLES"
  }

  const parts: string[] = ["DROP TABLE"]

  if (stmt.ifExists) {
    parts.push("IF EXISTS")
  }

  if (stmt.table) {
    parts.push(qualifiedNameToSql(stmt.table))
  }

  return parts.join(" ")
}

// =============================================================================
// TRUNCATE TABLE
// =============================================================================

function truncateTableToSql(stmt: AST.TruncateTableStatement): string {
  const parts: string[] = ["TRUNCATE TABLE"]

  if (stmt.ifExists) {
    parts.push("IF EXISTS")
  }

  if (stmt.only) {
    parts.push("ONLY")
  }

  parts.push(stmt.tables.map(qualifiedNameToSql).join(", "))

  if (stmt.keepSymbolMaps) {
    parts.push("KEEP SYMBOL MAPS")
  }

  return parts.join(" ")
}

// =============================================================================
// RENAME TABLE
// =============================================================================

function renameTableToSql(stmt: AST.RenameTableStatement): string {
  return `RENAME TABLE ${qualifiedNameToSql(stmt.from)} TO ${qualifiedNameToSql(stmt.to)}`
}

// =============================================================================
// SHOW
// =============================================================================

function showToSql(stmt: AST.ShowStatement): string {
  switch (stmt.showType) {
    case "tables":
      return "SHOW TABLES"
    case "columns":
      return `SHOW COLUMNS FROM ${qualifiedNameToSql(stmt.table!)}`
    case "partitions":
      return `SHOW PARTITIONS FROM ${qualifiedNameToSql(stmt.table!)}`
    case "createTable":
      return `SHOW CREATE TABLE ${qualifiedNameToSql(stmt.table!)}`
    case "createView":
      return `SHOW CREATE VIEW ${qualifiedNameToSql(stmt.table!)}`
    case "createMaterializedView":
      return `SHOW CREATE MATERIALIZED VIEW ${qualifiedNameToSql(stmt.table!)}`
    case "createLiveView":
      return `SHOW CREATE LIVE VIEW ${qualifiedNameToSql(stmt.table!)}`
    case "createDatabase": {
      let s = "SHOW CREATE DATABASE"
      const inc = stmt.databaseInclude
      if (inc) {
        s += inc.mode === "include" ? " INCLUDE" : " EXCLUDE"
        s += inc.all ? " ALL" : ` (${(inc.categories ?? []).join(", ")})`
      }
      return s
    }
    case "serverVersion":
      return "SHOW SERVER_VERSION"
    case "parameters":
      return "SHOW PARAMETERS"
    case "user":
      return stmt.name
        ? `SHOW USER ${qualifiedNameToSql(stmt.name)}`
        : "SHOW USER"
    case "users":
      return "SHOW USERS"
    case "groups":
      return stmt.name
        ? `SHOW GROUPS ${qualifiedNameToSql(stmt.name)}`
        : "SHOW GROUPS"
    case "serviceAccount":
      return stmt.name
        ? `SHOW SERVICE ACCOUNT ${qualifiedNameToSql(stmt.name)}`
        : "SHOW SERVICE ACCOUNT"
    case "serviceAccounts":
      return stmt.name
        ? `SHOW SERVICE ACCOUNTS ${qualifiedNameToSql(stmt.name)}`
        : "SHOW SERVICE ACCOUNTS"
    case "permissions":
      return stmt.name
        ? `SHOW PERMISSIONS ${qualifiedNameToSql(stmt.name)}`
        : "SHOW PERMISSIONS"
    case "transactionIsolationLevel":
      return "SHOW TRANSACTION ISOLATION LEVEL"
    case "maxIdentifierLength":
      return "SHOW max_identifier_length"
    case "standardConformingStrings":
      return "SHOW standard_conforming_strings"
    case "searchPath":
      return "SHOW search_path"
    case "dateStyle":
      return "SHOW datestyle"
    case "timeZone":
      return "SHOW TIME ZONE"
    case "serverVersionNum":
      return "SHOW server_version_num"
    case "defaultTransactionReadOnly":
      return "SHOW default_transaction_read_only"
    default:
      throw new Error(
        `Unknown show type: ${(stmt as { showType: string }).showType}`,
      )
  }
}

// =============================================================================
// EXPLAIN
// =============================================================================

function explainToSql(stmt: AST.ExplainStatement): string {
  if (stmt.format) {
    return `EXPLAIN (FORMAT ${stmt.format}) ${statementToSql(stmt.statement)}`
  }
  return `EXPLAIN ${statementToSql(stmt.statement)}`
}

// =============================================================================
// MATERIALIZED VIEW
// =============================================================================

function materializedViewRefreshToSql(
  refresh: AST.MaterializedViewRefresh,
): string {
  const parts: string[] = ["REFRESH"]
  if (refresh.mode === "immediate") parts.push("IMMEDIATE")
  else if (refresh.mode === "manual") parts.push("MANUAL")
  if (refresh.every) parts.push(`EVERY ${refresh.every}`)
  if (refresh.deferred) parts.push("DEFERRED")
  if (refresh.start) parts.push(`START ${escapeString(refresh.start)}`)
  if (refresh.timeZone)
    parts.push(`TIME ZONE ${escapeString(refresh.timeZone)}`)
  return parts.join(" ")
}

function materializedViewPeriodToSql(
  period: AST.MaterializedViewPeriod,
): string {
  const inner: string[] = []
  if (period.sampleByInterval) {
    inner.push("SAMPLE BY INTERVAL")
  } else {
    if (period.length) inner.push(`LENGTH ${period.length}`)
    if (period.timeZone)
      inner.push(`TIME ZONE ${escapeString(period.timeZone)}`)
    if (period.delay) inner.push(`DELAY ${period.delay}`)
  }
  return `PERIOD (${inner.join(" ")})`
}

function expireRowsClauseToSql(clause: AST.ExpireRowsClause): string {
  const parts = ["EXPIRE ROWS"]
  if (clause.mode === "when") {
    parts.push("WHEN", expressionToSql(clause.predicate!))
  } else if (clause.mode === "keepLatest") {
    parts.push("KEEP LATEST")
    if (clause.on) parts.push("ON", escapeIdentifier(clause.on))
    parts.push(
      `PARTITION BY ${(clause.partitionBy ?? []).map(escapeIdentifier).join(", ")}`,
    )
  } else {
    parts.push("KEEP")
    if (clause.keepCount !== undefined) parts.push(String(clause.keepCount))
    parts.push(clause.extremum === "lowest" ? "LOWEST" : "HIGHEST")
    parts.push("ON", escapeIdentifier(clause.column!))
    if (clause.partitionBy && clause.partitionBy.length > 0) {
      parts.push(
        `PARTITION BY ${clause.partitionBy.map(escapeIdentifier).join(", ")}`,
      )
    }
  }
  if (clause.cleanupEvery) parts.push("CLEANUP EVERY", clause.cleanupEvery)
  return parts.join(" ")
}

function createMaterializedViewToSql(
  stmt: AST.CreateMaterializedViewStatement,
): string {
  const parts: string[] = ["CREATE MATERIALIZED VIEW"]
  if (stmt.ifNotExists) parts.push("IF NOT EXISTS")
  parts.push(qualifiedNameToSql(stmt.view))
  if (stmt.baseTable)
    parts.push(`WITH BASE ${qualifiedNameToSql(stmt.baseTable)}`)
  if (stmt.refresh) parts.push(materializedViewRefreshToSql(stmt.refresh))
  if (stmt.period) parts.push(materializedViewPeriodToSql(stmt.period))
  let asSql = stmt.asParens
    ? `AS (${selectToSql(stmt.query)})`
    : `AS ${selectToSql(stmt.query)}`
  if (stmt.indexes && stmt.indexes.length > 0) {
    for (const idx of stmt.indexes) {
      asSql += ", " + indexDefToSql(idx)
    }
  }
  parts.push(asSql)
  if (stmt.timestamp)
    parts.push(`TIMESTAMP(${qualifiedNameToSql(stmt.timestamp)})`)
  if (stmt.partitionBy) parts.push(`PARTITION BY ${stmt.partitionBy}`)
  if (stmt.ttl)
    parts.push(`TTL ${formatTimeUnit(stmt.ttl.value, stmt.ttl.unit)}`)
  if (stmt.storagePolicy) parts.push(storagePolicyToSql(stmt.storagePolicy))
  if (stmt.expireRows) parts.push(expireRowsClauseToSql(stmt.expireRows))
  if (stmt.volume) parts.push(`IN VOLUME ${escapeIdentifier(stmt.volume)}`)
  if (stmt.ownedBy) parts.push(`OWNED BY ${escapeIdentifier(stmt.ownedBy)}`)
  if (stmt.replicateTo) parts.push(replicateToSql(stmt.replicateTo))
  return parts.join(" ")
}

function alterMaterializedViewToSql(
  stmt: AST.AlterMaterializedViewStatement,
): string {
  const parts: string[] = [
    `ALTER MATERIALIZED VIEW ${qualifiedNameToSql(stmt.view)}`,
  ]
  const action = stmt.action
  switch (action.actionType) {
    case "addIndex":
      parts.push(
        `ALTER COLUMN ${escapeIdentifier(action.column)} ADD INDEX` +
          indexOptionsToSql(
            action.indexType,
            action.indexInclude,
            action.capacity,
          ),
      )
      break
    case "symbolCapacity":
      parts.push(
        `ALTER COLUMN ${escapeIdentifier(action.column)} SYMBOL CAPACITY ${action.capacity}`,
      )
      break
    case "setTtl":
      parts.push(`SET TTL ${formatTimeUnit(action.ttl.value, action.ttl.unit)}`)
      break
    case "setExpireRows":
      parts.push("SET")
      parts.push(expireRowsClauseToSql(action.expireRows))
      break
    case "dropExpire":
      parts.push("DROP EXPIRE ROWS")
      break
    case "setRefreshLimit":
      parts.push(
        `SET REFRESH LIMIT ${formatTimeUnit(action.limit.value, action.limit.unit)}`,
      )
      break
    case "setRefresh": {
      const refreshParts: string[] = ["SET"]
      if (action.refresh)
        refreshParts.push(materializedViewRefreshToSql(action.refresh))
      else refreshParts.push("REFRESH")
      if (action.period)
        refreshParts.push(materializedViewPeriodToSql(action.period))
      parts.push(refreshParts.join(" "))
      break
    }
    case "dropIndex":
      parts.push(`ALTER COLUMN ${escapeIdentifier(action.column)} DROP INDEX`)
      break
    case "resumeWal": {
      let s = "RESUME WAL"
      if (action.fromTxn !== undefined)
        s += ` FROM TRANSACTION ${action.fromTxn}`
      parts.push(s)
      break
    }
    case "suspendWal":
      parts.push("SUSPEND WAL")
      if (action.code != null && action.message != null) {
        const code =
          typeof action.code === "number"
            ? String(action.code)
            : escapeString(action.code)
        parts.push(`WITH ${code}, ${escapeString(action.message)}`)
      }
      break
    case "rebaseWal": {
      parts.push("REBASE WAL")
      if (action.targetDir != null) {
        parts.push(`INTO ${escapeString(action.targetDir)}`)
      }
      break
    }
    case "setStoragePolicy":
      parts.push("SET")
      parts.push(storagePolicyToSql(action.policy))
      break
    case "setReplication":
      parts.push(`SET REPLICATION TO ${replicationTargetToSql(action)}`)
      break
    case "dropStoragePolicy":
      parts.push("DROP STORAGE POLICY")
      break
    case "enableStoragePolicy":
      parts.push("ENABLE STORAGE POLICY")
      break
    case "disableStoragePolicy":
      parts.push("DISABLE STORAGE POLICY")
      break
  }
  return parts.join(" ")
}

function dropMaterializedViewToSql(
  stmt: AST.DropMaterializedViewStatement,
): string {
  const parts: string[] = ["DROP MATERIALIZED VIEW"]
  if (stmt.ifExists) parts.push("IF EXISTS")
  parts.push(qualifiedNameToSql(stmt.view))
  return parts.join(" ")
}

function refreshMaterializedViewToSql(
  stmt: AST.RefreshMaterializedViewStatement,
): string {
  const parts: string[] = [
    "REFRESH MATERIALIZED VIEW",
    qualifiedNameToSql(stmt.view),
  ]
  if (stmt.mode === "full") parts.push("FULL")
  else if (stmt.mode === "incremental") parts.push("INCREMENTAL")
  else if (stmt.mode === "stats") parts.push("STATS")
  else if (stmt.mode === "range") {
    parts.push(
      `RANGE FROM ${escapeString(stmt.from!)} TO ${escapeString(stmt.to!)}`,
    )
  }
  return parts.join(" ")
}

// =============================================================================
// DECLARE
// =============================================================================

function declareClauseToSql(clause: AST.DeclareClause): string {
  const assignments = clause.assignments.map((a) => {
    const prefix =
      (a.overridable ? "OVERRIDABLE " : "") + (a.audited ? "AUDITED " : "")
    return `${prefix}@${a.name} := ${expressionToSql(a.value)}`
  })
  return `DECLARE ${assignments.join(", ")}`
}

// =============================================================================
// USER / AUTH
// =============================================================================

function createUserToSql(stmt: AST.CreateUserStatement): string {
  const parts: string[] = ["CREATE USER"]
  if (stmt.ifNotExists) parts.push("IF NOT EXISTS")
  parts.push(qualifiedNameToSql(stmt.user))
  if (stmt.noPassword) parts.push("WITH NO PASSWORD")
  else if (stmt.password)
    parts.push(`WITH PASSWORD ${escapeString(stmt.password)}`)
  return parts.join(" ")
}

function createGroupToSql(stmt: AST.CreateGroupStatement): string {
  const parts: string[] = ["CREATE GROUP"]
  if (stmt.ifNotExists) parts.push("IF NOT EXISTS")
  parts.push(qualifiedNameToSql(stmt.group))
  if (stmt.externalAlias)
    parts.push(`WITH EXTERNAL ALIAS ${escapeString(stmt.externalAlias)}`)
  return parts.join(" ")
}

function resourceGroupPolicyToSql(options: AST.ResourceGroupOption[]): string {
  return `(${options
    .map((o) => (o.value !== undefined ? `${o.name} = ${o.value}` : o.name))
    .join(", ")})`
}

function resourceGroupToSql(
  stmt:
    | AST.CreateResourceGroupStatement
    | AST.AlterResourceGroupStatement
    | AST.DropResourceGroupStatement,
): string {
  const name = qualifiedNameToSql(stmt.group)
  if (stmt.type === "createResourceGroup") {
    const parts = ["CREATE RESOURCE GROUP"]
    if (stmt.ifNotExists) parts.push("IF NOT EXISTS")
    parts.push(name)
    if (stmt.options)
      parts.push(`WITH ${resourceGroupPolicyToSql(stmt.options)}`)
    return parts.join(" ")
  }
  if (stmt.type === "dropResourceGroup") {
    return `DROP RESOURCE GROUP ${stmt.ifExists ? "IF EXISTS " : ""}${name}`
  }
  if (stmt.action === "rename") {
    return `ALTER RESOURCE GROUP ${name} RENAME TO ${qualifiedNameToSql(stmt.newName!)}`
  }
  return `ALTER RESOURCE GROUP ${name} ${stmt.action.toUpperCase()} ${resourceGroupPolicyToSql(stmt.options ?? [])}`
}

function principalResourceGroupToSql(
  group: AST.QualifiedName | undefined,
  mappingPriority: string | undefined,
): string {
  if (!group) return "UNSET RESOURCE GROUP"
  let s = `SET RESOURCE GROUP ${qualifiedNameToSql(group)}`
  if (mappingPriority !== undefined) s += ` MAPPING PRIORITY ${mappingPriority}`
  return s
}

function alterGroupToSql(stmt: AST.AlterGroupStatement): string {
  const parts: string[] = ["ALTER GROUP", qualifiedNameToSql(stmt.group)]
  if (
    stmt.action === "setResourceGroup" ||
    stmt.action === "unsetResourceGroup"
  ) {
    parts.push(
      principalResourceGroupToSql(stmt.resourceGroup, stmt.mappingPriority),
    )
  } else if (stmt.action === "setMemoryLimit") {
    parts.push(`SET MEMORY LIMIT ${stmt.memoryLimit}`)
  } else if (stmt.action === "setAlias") {
    parts.push(`WITH EXTERNAL ALIAS ${escapeString(stmt.externalAlias!)}`)
  } else {
    parts.push(`DROP EXTERNAL ALIAS ${escapeString(stmt.externalAlias!)}`)
  }
  return parts.join(" ")
}

function backupToSql(stmt: AST.BackupStatement): string {
  if (stmt.action === "database") {
    return stmt.to ? "BACKUP DATABASE TO default" : "BACKUP DATABASE"
  }
  if (stmt.action === "abort") return "BACKUP ABORT"
  if (stmt.action === "forgetInstance") {
    let s = `BACKUP FORGET INSTANCE ${escapeString(stmt.instanceName!)}`
    if (stmt.from) s += ` FROM ${escapeIdentifier(stmt.from)}`
    return s
  }
  let s = `BACKUP TABLE ${(stmt.tables ?? []).map(qualifiedNameToSql).join(", ")}`
  if (stmt.to) s += ` TO ${escapeIdentifier(stmt.to)}`
  return s
}

function restoreTableToSql(stmt: AST.RestoreTableStatement): string {
  const parts: string[] = [
    `RESTORE TABLE ${restoreTableNameToSql(stmt.table)}`,
    `FROM ${escapeIdentifier(stmt.from)}`,
  ]
  if (stmt.atTxn !== undefined) parts.push(`AT TXN ${stmt.atTxn}`)
  else if (stmt.atTimestamp !== undefined)
    parts.push(`AT ${escapeString(stmt.atTimestamp)}`)
  parts.push(`AS ${qualifiedNameToSql(stmt.as)}`)
  if (stmt.replicateTo) parts.push(replicateToSql(stmt.replicateTo))
  if (stmt.ownedBy) parts.push(`OWNED BY ${escapeIdentifier(stmt.ownedBy)}`)
  return parts.join(" ")
}

// A table directory such as trades~3 must be quoted; the server takes it as a
// string literal ('trades~3').
function restoreTableNameToSql(name: AST.QualifiedName): string {
  if (name.parts.length === 1 && name.parts[0].includes("~")) {
    return escapeString(name.parts[0])
  }
  return qualifiedNameToSql(name)
}

function switchToSql(stmt: AST.SwitchStatement): string {
  if (stmt.action === "status") return "SWITCH STATUS"
  if (stmt.action === "coldStorageStatus") return "SWITCH COLD STORAGE STATUS"
  const coldStorage = stmt.action === "coldStorageRole"
  let s = coldStorage
    ? `SWITCH COLD STORAGE ROLE TO ${stmt.role}`
    : `SWITCH ROLE TO ${stmt.role}`
  if (coldStorage && stmt.force) s += " FORCE"
  if (stmt.timeout !== undefined) s += ` TIMEOUT ${stmt.timeout}`
  return s
}

function createServiceAccountToSql(
  stmt: AST.CreateServiceAccountStatement,
): string {
  const parts: string[] = ["CREATE SERVICE ACCOUNT"]
  if (stmt.ifNotExists) parts.push("IF NOT EXISTS")
  parts.push(qualifiedNameToSql(stmt.account))
  if (stmt.noPassword) parts.push("WITH NO PASSWORD")
  else if (stmt.password)
    parts.push(`WITH PASSWORD ${escapeString(stmt.password)}`)
  if (stmt.ownedBy) parts.push(`OWNED BY ${escapeIdentifier(stmt.ownedBy)}`)
  return parts.join(" ")
}

function alterUserActionToSql(action: AST.AlterUserAction): string {
  switch (action.actionType) {
    case "enable":
      return "ENABLE"
    case "disable":
      return "DISABLE"
    case "password":
      if (action.noPassword) return "WITH NO PASSWORD"
      return `WITH PASSWORD ${escapeString(action.password!)}`
    case "setMemoryLimit":
      return `SET MEMORY LIMIT ${action.limit}`
    case "setResourceGroup":
    case "unsetResourceGroup":
      return principalResourceGroupToSql(
        action.resourceGroup,
        action.mappingPriority,
      )
    case "createToken": {
      const parts = [`CREATE TOKEN TYPE ${action.tokenType}`]
      if (action.publicKeyX != null && action.publicKeyY != null) {
        parts.push(
          `WITH PUBLIC KEY X ${escapeString(action.publicKeyX)} Y ${escapeString(action.publicKeyY)}`,
        )
      }
      if (action.ttl) parts.push(`WITH TTL ${escapeString(action.ttl)}`)
      if (action.refresh) parts.push("REFRESH")
      if (action.transient) parts.push("TRANSIENT")
      return parts.join(" ")
    }
    case "dropToken": {
      const parts = [`DROP TOKEN TYPE ${action.tokenType}`]
      if (action.token) parts.push(escapeString(action.token))
      return parts.join(" ")
    }
  }
}

function alterUserToSql(stmt: AST.AlterUserStatement): string {
  return `ALTER USER ${qualifiedNameToSql(stmt.user)} ${alterUserActionToSql(stmt.action)}`
}

function alterServiceAccountToSql(
  stmt: AST.AlterServiceAccountStatement,
): string {
  return `ALTER SERVICE ACCOUNT ${qualifiedNameToSql(stmt.account)} ${alterUserActionToSql(stmt.action)}`
}

function dropUserToSql(stmt: AST.DropUserStatement): string {
  const parts: string[] = ["DROP USER"]
  if (stmt.ifExists) parts.push("IF EXISTS")
  parts.push(qualifiedNameToSql(stmt.user))
  return parts.join(" ")
}

function dropGroupToSql(stmt: AST.DropGroupStatement): string {
  const parts: string[] = ["DROP GROUP"]
  if (stmt.ifExists) parts.push("IF EXISTS")
  parts.push(qualifiedNameToSql(stmt.group))
  return parts.join(" ")
}

function dropServiceAccountToSql(
  stmt: AST.DropServiceAccountStatement,
): string {
  const parts: string[] = ["DROP SERVICE ACCOUNT"]
  if (stmt.ifExists) parts.push("IF EXISTS")
  parts.push(qualifiedNameToSql(stmt.account))
  return parts.join(" ")
}

function addUserToSql(stmt: AST.AddUserStatement): string {
  return `ADD USER ${qualifiedNameToSql(stmt.user)} TO ${stmt.groups.map(qualifiedNameToSql).join(", ")}`
}

function removeUserToSql(stmt: AST.RemoveUserStatement): string {
  return `REMOVE USER ${qualifiedNameToSql(stmt.user)} FROM ${stmt.groups.map(qualifiedNameToSql).join(", ")}`
}

function grantOnTargetToSql(on: AST.GrantOnTarget): string {
  if (on.allTables) return "ON ALL TABLES"
  if (on.tables) {
    const tableParts = on.tables.map((t) => {
      let sql = qualifiedNameToSql(t.table)
      if (t.allColumns) {
        sql +=
          t.excludeColumns && t.excludeColumns.length > 0
            ? ` (* EXCLUDE(${t.excludeColumns.map(escapeIdentifier).join(", ")}))`
            : " (*)"
      } else if (t.columns && t.columns.length > 0) {
        sql += ` (${t.columns.map(escapeIdentifier).join(", ")})`
      }
      return sql
    })
    return `ON ${tableParts.join(", ")}`
  }
  return ""
}

function grantToSql(stmt: AST.GrantStatement): string {
  const parts: string[] = [`GRANT ${stmt.permissions.join(", ")}`]
  if (stmt.on) parts.push(grantOnTargetToSql(stmt.on))
  parts.push(`TO ${qualifiedNameToSql(stmt.to)}`)
  if (stmt.grantOption) parts.push("WITH GRANT OPTION")
  if (stmt.verification) parts.push("WITH VERIFICATION")
  return parts.join(" ")
}

function revokeToSql(stmt: AST.RevokeStatement): string {
  const parts: string[] = [`REVOKE ${stmt.permissions.join(", ")}`]
  if (stmt.on) parts.push(grantOnTargetToSql(stmt.on))
  parts.push(`FROM ${qualifiedNameToSql(stmt.from)}`)
  if (stmt.verification) parts.push("WITH VERIFICATION")
  return parts.join(" ")
}

function grantAssumeToSql(
  stmt: AST.GrantAssumeServiceAccountStatement,
): string {
  const parts: string[] = [
    `GRANT ASSUME SERVICE ACCOUNT ${qualifiedNameToSql(stmt.account)} TO ${(stmt.toList ?? [stmt.to]).map(qualifiedNameToSql).join(", ")}`,
  ]
  if (stmt.grantOption) parts.push("WITH GRANT OPTION")
  return parts.join(" ")
}

function revokeAssumeToSql(
  stmt: AST.RevokeAssumeServiceAccountStatement,
): string {
  return `REVOKE ASSUME SERVICE ACCOUNT ${qualifiedNameToSql(stmt.account)} FROM ${(stmt.fromList ?? [stmt.from]).map(qualifiedNameToSql).join(", ")}`
}

// =============================================================================
// ADMIN OPERATIONS
// =============================================================================

function vacuumTableToSql(stmt: AST.VacuumTableStatement): string {
  return `VACUUM TABLE ${qualifiedNameToSql(stmt.table)}`
}

function resumeWalToSql(stmt: AST.ResumeWalStatement): string {
  const parts: string[] = ["RESUME WAL"]
  if (stmt.fromTransaction != null)
    parts.push(`FROM TRANSACTION ${stmt.fromTransaction}`)
  else if (stmt.fromTxn != null) parts.push(`FROM TXN ${stmt.fromTxn}`)
  return parts.join(" ")
}

function setTypeToSql(stmt: AST.SetTypeStatement): string {
  const parts: string[] = ["SET TYPE"]
  if (stmt.bypass) parts.push("BYPASS")
  parts.push("WAL")
  return parts.join(" ")
}

function reindexTableToSql(stmt: AST.ReindexTableStatement): string {
  const parts: string[] = ["REINDEX TABLE", qualifiedNameToSql(stmt.table)]
  if (stmt.columns && stmt.columns.length > 0) {
    parts.push(`COLUMN ${stmt.columns.map(escapeIdentifier).join(", ")}`)
  }
  if (stmt.partitions && stmt.partitions.length > 0) {
    parts.push(
      `PARTITION ${stmt.partitions.map((p) => escapeString(p)).join(", ")}`,
    )
  }
  if (stmt.lockExclusive) parts.push("LOCK EXCLUSIVE")
  return parts.join(" ")
}

function copyOptionToSql(opt: AST.CopyOption): string {
  if (opt.value === undefined) return opt.key
  if (opt.value === true) return `${opt.key} TRUE`
  if (opt.value === false) return `${opt.key} FALSE`
  if (typeof opt.value === "string")
    return `${opt.key} ${opt.quoted ? escapeString(opt.value) : opt.value}`
  if (Array.isArray(opt.value)) return `${opt.key} ${opt.value.join(" ")}`
  return `${opt.key} ${opt.value}`
}

function copyFromToSql(stmt: AST.CopyFromStatement): string {
  const parts: string[] = [
    `COPY ${qualifiedNameToSql(stmt.table)} FROM ${escapeString(stmt.file)}`,
  ]
  if (stmt.options && stmt.options.length > 0) {
    parts.push(`WITH ${stmt.options.map(copyOptionToSql).join(" ")}`)
  }
  return parts.join(" ")
}

function copyToToSql(stmt: AST.CopyToStatement): string {
  let source: string
  if ("type" in stmt.source && stmt.source.type === "select") {
    source = `(${selectToSql(stmt.source)})`
  } else {
    source = qualifiedNameToSql(stmt.source)
  }
  const parts: string[] = [
    `COPY ${source} TO ${escapeString(stmt.destination)}`,
  ]
  if (stmt.options && stmt.options.length > 0) {
    parts.push(`WITH ${stmt.options.map(copyOptionToSql).join(" ")}`)
  }
  return parts.join(" ")
}

function pivotClauseToSql(pivot: AST.PivotClause): string {
  const pivotParts: string[] = []
  const aggs = pivot.aggregations.map((agg) => {
    let sql = expressionToSql(agg.expression)
    if (agg.alias) {
      sql += ` AS ${escapeIdentifier(agg.alias)}`
    }
    return sql
  })
  pivotParts.push(aggs.join(", "))
  for (let i = 0; i < pivot.pivots.length; i++) {
    const p = pivot.pivots[i]
    const prefix = i === 0 ? "FOR " : ""
    let forSql = `${prefix}${expressionToSql(p.expression)} IN (`
    if (p.in.select) {
      forSql += selectToSql(p.in.select)
    } else if (p.in.values) {
      forSql += p.in.values
        .map((v) => {
          let sql = expressionToSql(v.expression)
          if (v.alias) {
            sql += ` AS ${escapeIdentifier(v.alias)}`
          }
          return sql
        })
        .join(", ")
    }
    forSql += ")"
    pivotParts.push(forSql)
  }
  if (pivot.groupBy && pivot.groupBy.length > 0) {
    pivotParts.push(`GROUP BY ${pivot.groupBy.map(expressionToSql).join(", ")}`)
  }
  const alias = pivot.alias ? ` AS ${escapeIdentifier(pivot.alias)}` : ""
  return `PIVOT (${pivotParts.join(" ")})${alias}`
}

// =============================================================================
// PIVOT
// =============================================================================

function pivotToSql(stmt: AST.PivotStatement): string {
  const parts: string[] = []

  // Source: (SELECT ...) or tableName
  if ("type" in stmt.source && stmt.source.type === "select") {
    parts.push(`(${selectToSql(stmt.source)})`)
  } else {
    parts.push(qualifiedNameToSql(stmt.source))
  }

  // WHERE (before PIVOT keyword)
  if (stmt.where) {
    parts.push("WHERE")
    parts.push(expressionToSql(stmt.where))
  }

  // PIVOT (aggregations, FOR...IN clauses, GROUP BY)
  const pivotParts: string[] = []

  // Aggregations
  const aggs = stmt.aggregations.map((agg) => {
    let sql = expressionToSql(agg.expression)
    if (agg.alias) {
      sql += ` AS ${escapeIdentifier(agg.alias)}`
    }
    return sql
  })
  pivotParts.push(aggs.join(", "))

  // FOR...IN clauses
  for (let i = 0; i < stmt.pivots.length; i++) {
    const pivot = stmt.pivots[i]
    const prefix = i === 0 ? "FOR " : ""
    let forSql = `${prefix}${expressionToSql(pivot.expression)} IN (`
    if (pivot.in.select) {
      forSql += selectToSql(pivot.in.select)
    } else if (pivot.in.values) {
      forSql += pivot.in.values
        .map((v) => {
          let sql = expressionToSql(v.expression)
          if (v.alias) {
            sql += ` AS ${escapeIdentifier(v.alias)}`
          }
          return sql
        })
        .join(", ")
    }
    forSql += ")"
    pivotParts.push(forSql)
  }

  // GROUP BY inside PIVOT
  if (stmt.groupBy && stmt.groupBy.length > 0) {
    pivotParts.push(`GROUP BY ${stmt.groupBy.map(expressionToSql).join(", ")}`)
  }

  parts.push(`PIVOT (${pivotParts.join(" ")})`)

  // Alias
  if (stmt.alias) {
    parts.push(`AS ${escapeIdentifier(stmt.alias)}`)
  }

  // ORDER BY
  if (stmt.orderBy && stmt.orderBy.length > 0) {
    parts.push("ORDER BY")
    parts.push(stmt.orderBy.map(orderByItemToSql).join(", "))
  }

  // LIMIT
  if (stmt.limit) {
    parts.push("LIMIT")
    if (stmt.limit.upperBound) {
      parts.push(`${expressionToSql(stmt.limit.lowerBound)},`)
      parts.push(expressionToSql(stmt.limit.upperBound))
    } else {
      parts.push(expressionToSql(stmt.limit.lowerBound))
    }
  }

  return parts.join(" ")
}

// =============================================================================
// Expressions
// =============================================================================

export function expressionToSql(expr: AST.Expression): string {
  if (!expr) return ""
  switch (expr.type) {
    case "binary":
      return binaryExprToSql(expr)
    case "unary":
      return unaryExprToSql(expr)
    case "column":
      return qualifiedNameToSql(expr.name)
    case "variable":
      return `@${expr.name}`
    case "bindVariable":
      return expr.name
    case "literal":
      return literalToSql(expr)
    case "function":
      return functionToSql(expr)
    case "case":
      return caseExprToSql(expr)
    case "cast":
      return castExprToSql(expr)
    case "typeCast":
      return typeCastExprToSql(expr)
    case "atTimeZone":
      return `${expressionToSql(expr.expression)} AT TIME ZONE ${expressionToSql(expr.timeZone)}`
    case "memberAccess":
      return `${expressionToSql(expr.expression)}.${escapeIdentifier(expr.member)}`
    case "in":
      return inExprToSql(expr)
    case "between":
      return betweenExprToSql(expr)
    case "within":
      return withinExprToSql(expr)
    case "isNull":
      return isNullExprToSql(expr)
    case "isBoolean":
      return `${expressionToSql(expr.expression)} IS ${expr.not ? "NOT " : ""}${expr.value ? "TRUE" : "FALSE"}`
    case "paren": {
      const inner = [expressionToSql(expr.expression)]
      if (expr.additionalExpressions) {
        inner.push(...expr.additionalExpressions.map(expressionToSql))
      }
      return `(${inner.join(", ")})`
    }
    case "arrayLiteral":
      return arrayLiteralToSql(expr)
    case "arrayAccess":
      return arrayAccessToSql(expr)
    case "subquery":
      return `(${selectToSql(expr.query)})`
    default:
      throw new Error(
        `Unknown expression type: ${(expr as { type: string }).type}`,
      )
  }
}

// QuestDB operator precedence (lower number = binds tighter).
// Matches https://questdb.io/docs/reference/operators/precedence/
const OPERATOR_PRECEDENCE: Record<string, number> = {
  "*": 4,
  "/": 4,
  "%": 4,
  "+": 5,
  "-": 5,
  "<<": 6,
  ">>": 6,
  "<<=": 6,
  ">>=": 6,
  "||": 7,
  "&": 8,
  "^": 9,
  "|": 10,
  "<": 12,
  "<=": 12,
  ">": 12,
  ">=": 12,
  "=": 13,
  "~": 13,
  "!=": 13,
  "<>": 13,
  "<> ALL": 13,
  "!= ALL": 13,
  "!~": 13,
  LIKE: 13,
  ILIKE: 13,
  "NOT LIKE": 13,
  "NOT ILIKE": 13,
  AND: 15,
  OR: 16,
}

function operatorPrecedence(op: string): number {
  return OPERATOR_PRECEDENCE[op.toUpperCase()] ?? OPERATOR_PRECEDENCE[op] ?? 99
}

function binaryExprToSql(expr: AST.BinaryExpression): string {
  const prec = operatorPrecedence(expr.operator)

  let left = expressionToSql(expr.left)
  if (
    expr.left.type === "binary" &&
    operatorPrecedence(expr.left.operator) > prec
  ) {
    left = `(${left})`
  }

  let right = expressionToSql(expr.right)
  if (
    expr.right.type === "binary" &&
    operatorPrecedence(expr.right.operator) >= prec
  ) {
    right = `(${right})`
  }

  return `${left} ${expr.operator} ${right}`
}

function unaryExprToSql(expr: AST.UnaryExpression): string {
  const operand = expressionToSql(expr.operand)
  if (expr.operator === "NOT") {
    return `NOT ${operand}`
  }
  // `- -a`: keep a space so the two minuses do not lex as a `--` comment
  if (expr.operator === "-" && operand.startsWith("-")) {
    return `- ${operand}`
  }
  return `${expr.operator}${operand}`
}

function literalToSql(lit: AST.Literal): string {
  switch (lit.literalType) {
    case "string": {
      // raw is set for E'...' strings, which must keep their prefix
      const str = lit.raw ?? escapeString(String(lit.value))
      return lit.typeName ? `${lit.typeName} ${str}` : str
    }
    case "number":
      if (lit.raw != null) return lit.raw
      return String(lit.value)
    case "boolean":
      return lit.value ? "TRUE" : "FALSE"
    case "null":
      return "NULL"
    case "geohash":
    case "duration":
      return String(lit.value)
    default:
      return String(lit.value)
  }
}

function functionToSql(fn: AST.FunctionCall): string {
  let args: string

  if (fn.subquery) {
    args = selectToSql(fn.subquery)
  } else if (fn.star) {
    args = "*"
  } else if (fn.args.length === 0) {
    args = ""
  } else {
    const prefix = fn.distinct ? "DISTINCT " : ""
    const separator = fn.fromSeparator ? " FROM " : ", "
    args = prefix + fn.args.map(expressionToSql).join(separator)
  }

  let sql = `${fn.name}(${args})`

  if (fn.ignoreNulls) {
    sql += " IGNORE NULLS"
  }
  if (fn.respectNulls) {
    sql += " RESPECT NULLS"
  }

  if (fn.over) {
    // Named window reference: `OVER w` (no parens).
    if (fn.over.windowName) {
      sql += ` OVER ${fn.over.windowName}`
    } else {
      sql += ` OVER (${windowSpecToSql(fn.over)})`
    }
  }

  return sql
}

function windowSpecToSql(spec: AST.WindowSpecification): string {
  const parts: string[] = []

  if (spec.partitionBy && spec.partitionBy.length > 0) {
    parts.push(
      `PARTITION BY ${spec.partitionBy.map(expressionToSql).join(", ")}`,
    )
  }

  if (spec.orderBy && spec.orderBy.length > 0) {
    parts.push(`ORDER BY ${spec.orderBy.map(orderByItemToSql).join(", ")}`)
  }

  if (spec.frame) {
    parts.push(windowFrameToSql(spec.frame))
  }

  if (spec.anchor) {
    parts.push(anchorClauseToSql(spec.anchor))
  }

  return parts.join(" ")
}

function anchorClauseToSql(a: AST.AnchorClause): string {
  if (a.kind === "expression") {
    return `ANCHOR EXPRESSION ${expressionToSql(a.expr!)}`
  }
  let s = `ANCHOR DAILY ${escapeString(a.time!)}`
  if (a.timezone) s += ` ${escapeString(a.timezone)}`
  return s
}

function namedWindowToSql(w: AST.NamedWindow): string {
  const inner: string[] = []
  if (w.baseWindow) inner.push(w.baseWindow)
  if (w.partitionBy && w.partitionBy.length > 0) {
    inner.push(`PARTITION BY ${w.partitionBy.map(expressionToSql).join(", ")}`)
  }
  if (w.orderBy && w.orderBy.length > 0) {
    inner.push(`ORDER BY ${w.orderBy.map(orderByItemToSql).join(", ")}`)
  }
  if (w.frame) {
    inner.push(windowFrameToSql(w.frame))
  }
  if (w.anchor) {
    inner.push(anchorClauseToSql(w.anchor))
  }
  return `${w.name} AS (${inner.join(" ")})`
}

function windowFrameToSql(frame: AST.WindowFrame): string {
  const mode = frame.mode.toUpperCase()
  let sql: string
  if (frame.start && frame.end) {
    sql = `${mode} BETWEEN ${windowFrameBoundToSql(frame.start)} AND ${windowFrameBoundToSql(frame.end)}`
  } else if (frame.start) {
    sql = `${mode} ${windowFrameBoundToSql(frame.start)}`
  } else {
    sql = mode
  }
  if (frame.exclude) {
    switch (frame.exclude) {
      case "currentRow":
        sql += " EXCLUDE CURRENT ROW"
        break
      case "group":
        sql += " EXCLUDE GROUP"
        break
      case "ties":
        sql += " EXCLUDE TIES"
        break
      case "noOthers":
        sql += " EXCLUDE NO OTHERS"
        break
    }
  }
  return sql
}

function windowFrameBoundToSql(bound: AST.WindowFrameBound): string {
  if (!bound) return ""
  switch (bound.kind) {
    case "unboundedPreceding":
      return "UNBOUNDED PRECEDING"
    case "unboundedFollowing":
      return "UNBOUNDED FOLLOWING"
    case "currentRow":
      return "CURRENT ROW"
    case "preceding":
      return `${bound.duration ?? expressionToSql(bound.value!)} PRECEDING`
    case "following":
      return `${bound.duration ?? expressionToSql(bound.value!)} FOLLOWING`
    default:
      throw new Error(
        `Unknown window frame bound: ${(bound as { kind: string }).kind}`,
      )
  }
}

function caseExprToSql(expr: AST.CaseExpression): string {
  const parts: string[] = ["CASE"]

  if (expr.operand) {
    parts.push(expressionToSql(expr.operand))
  }

  for (const { when, then } of expr.whenClauses) {
    parts.push(`WHEN ${expressionToSql(when)} THEN ${expressionToSql(then)}`)
  }

  if (expr.elseClause) {
    parts.push(`ELSE ${expressionToSql(expr.elseClause)}`)
  }

  parts.push("END")
  return parts.join(" ")
}

function castExprToSql(expr: AST.CastExpression): string {
  return `CAST(${expressionToSql(expr.expression)} AS ${expr.dataType})`
}

function typeCastExprToSql(expr: AST.TypeCastExpression): string {
  return `${expressionToSql(expr.expression)}::${expr.dataType}`
}

function inExprToSql(expr: AST.InExpression): string {
  const left = expressionToSql(expr.expression)
  const values = expr.values.map(expressionToSql).join(", ")
  const not = expr.not ? " NOT" : ""
  if (expr.parenthesized || expr.values.length > 1) {
    return `${left}${not} IN (${values})`
  }
  // For timestamp with range-returning functions like today() or yesterday()
  return `${left}${not} IN ${values}`
}

function betweenExprToSql(expr: AST.BetweenExpression): string {
  const left = expressionToSql(expr.expression)
  const low = expressionToSql(expr.low)
  const high = expressionToSql(expr.high)
  const not = expr.not ? " NOT" : ""
  return `${left}${not} BETWEEN ${low} AND ${high}`
}

function withinExprToSql(expr: AST.WithinExpression): string {
  const left = expressionToSql(expr.expression)
  const values = expr.values.map(expressionToSql).join(", ")
  return `${left}${expr.not ? " NOT" : ""} WITHIN (${values})`
}

function isNullExprToSql(expr: AST.IsNullExpression): string {
  const left = expressionToSql(expr.expression)
  return `${left} IS ${expr.not ? "NOT " : ""}NULL`
}

// =============================================================================
// Array expressions
// =============================================================================

function arrayLiteralToSql(expr: AST.ArrayLiteral): string {
  const elements = expr.elements.map((el) => {
    if (el.type === "arrayLiteral") {
      return arrayLiteralToSql(el)
    }
    return expressionToSql(el)
  })
  const prefix = expr.hasArrayKeyword ? "ARRAY" : ""
  return `${prefix}[${elements.join(", ")}]`
}

function arrayAccessToSql(expr: AST.ArrayAccessExpression): string {
  let sql = expressionToSql(expr.array)
  const parts: string[] = []
  for (const sub of expr.subscripts) {
    if ("type" in sub && sub.type === "arraySlice") {
      const start = sub.start ? expressionToSql(sub.start) : ""
      const end = sub.end ? expressionToSql(sub.end) : ""
      parts.push(`${start}:${end}`)
    } else {
      parts.push(expressionToSql(sub))
    }
  }
  sql += `[${parts.join(", ")}]`
  return sql
}

// =============================================================================
// Helpers
// =============================================================================

function latestOnToSql(latest: AST.LatestOnClause): string {
  // @variables are kept as one-part names and printed as written
  const name = (n: AST.QualifiedName) =>
    n.parts.length === 1 && n.parts[0].startsWith("@")
      ? n.parts[0]
      : qualifiedNameToSql(n)
  const keys = latest.partitionBy.map(name).join(", ")
  return latest.timestamp
    ? `LATEST ON ${name(latest.timestamp)} PARTITION BY ${keys}`
    : `LATEST BY ${keys}`
}

function qualifiedNameToSql(name: AST.QualifiedName): string {
  if (!name || !name.parts) return ""
  return name.parts.map(escapeIdentifier).join(".")
}

function groupingSetsToSql(spec: AST.GroupingSets): string {
  const keys = (cols: AST.GroupingKey[] | undefined) =>
    (cols ?? []).map(expressionToSql).join(", ")
  if (spec.kind === "groupingSets") {
    const sets = (spec.sets ?? []).map((set) => `(${keys(set)})`)
    return `GROUPING SETS (${sets.join(", ")})`
  }
  return `${spec.kind === "cube" ? "CUBE" : "ROLLUP"}(${keys(spec.columns)})`
}

function escapeString(value: string): string {
  return `'${value.replace(/'/g, "''")}'`
}

function escapeIdentifier(name: string): string {
  if (
    /^[a-zA-Z_\u0080-\uFFFF][a-zA-Z0-9_$\u0080-\uFFFF]*$/.test(name) &&
    !RESERVED_KEYWORDS.has(name.toLowerCase())
  ) {
    return name
  }
  return `"${name.replace(/"/g, '""')}"`
}
