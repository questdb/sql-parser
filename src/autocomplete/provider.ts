// =============================================================================
// Autocomplete Provider
// =============================================================================
// Factory function that creates an autocomplete provider.
// This is the main entry point for UI integration.
//
// Usage in UI:
//   import { createAutocompleteProvider } from "@questdb/sql-parser";
//
//   const provider = createAutocompleteProvider({
//     tables: [{ name: "trades" }, { name: "orders" }],
//     columns: {
//       trades: [{ name: "symbol", type: "STRING" }, ...],
//       orders: [{ name: "id", type: "LONG" }, ...],
//     },
//   });
//
//   const suggestions = provider.getSuggestions("SELECT ", 7);
// =============================================================================

import type { IToken } from "chevrotain"
import { getContentAssist } from "./content-assist"
import { buildSuggestions } from "./suggestion-builder"
import {
  shouldSkipToken,
  SKIP_TOKENS,
  PUNCTUATION_TOKENS,
  EXPRESSION_OPERATORS,
  tokenNameToKeyword,
} from "./token-classification"
import type { AutocompleteProvider, SchemaInfo, Suggestion } from "./types"
import { SuggestionKind, SuggestionPriority } from "./types"
import {
  scalarFunctions,
  aggregateFunctions,
  windowFunctions,
  tableValuedFunctions,
} from "../grammar/functions"

const EXPRESSION_OPERATOR_LABELS = new Set(
  [...EXPRESSION_OPERATORS].map(tokenNameToKeyword),
)

function isSchemaColumn(
  image: string,
  tablesInScope: { table: string; alias?: string }[],
  schema: SchemaInfo,
): boolean {
  const nameLower = image.toLowerCase()
  for (const ref of tablesInScope) {
    const cols = schema.columns[ref.table.toLowerCase()]
    if (cols?.some((c) => c.name.toLowerCase() === nameLower)) return true
  }
  for (const cols of Object.values(schema.columns)) {
    if (cols.some((c) => c.name.toLowerCase() === nameLower)) return true
  }
  return false
}

const TABLE_NAME_TOKENS = new Set([
  "From",
  "Join",
  "Asof",
  "Lt",
  "Splice",
  "Cross",
  "Into",
  "Update",
  "Table",
  "View",
])

/**
 * Pre-built index: lowercase table name → Set of lowercase column names.
 * Built once at provider creation time so per-request ranking is O(N×M)
 * rather than O(N×C).
 */
function buildColumnIndex(schema: SchemaInfo): Map<string, Set<string>> {
  const index = new Map<string, Set<string>>()
  for (const table of schema.tables) {
    const key = table.name.toLowerCase()
    const cols = schema.columns[key]
    if (cols) {
      index.set(key, new Set(cols.map((c) => c.name.toLowerCase())))
    }
  }
  return index
}

/**
 * Boost the priority of table suggestions based on how many of the referenced
 * columns they contain:
 *
 *   - ALL referenced columns present  → SuggestionPriority.High   (full match)
 *   - SOME referenced columns present → SuggestionPriority.Medium (partial match)
 *   - No referenced columns           → priority unchanged          (no match)
 *
 * Graceful fallback: if no table has any referenced column at all, nothing is
 * changed so the caller still sees all tables at their default priority.
 *
 * @param suggestions     - The suggestion array (mutated in place)
 * @param referencedColumns - Lowercase column names found in expression context
 * @param columnIndex     - Pre-built map of table → column name set
 */
function rankTableSuggestions(
  suggestions: Suggestion[],
  referencedColumns: Set<string>,
  columnIndex: Map<string, Set<string>>,
): void {
  if (referencedColumns.size === 0) return

  // Score each table: how many referenced columns does it contain?
  const scores = new Map<string, number>()
  for (const [tableName, colNames] of columnIndex) {
    let count = 0
    for (const ref of referencedColumns) {
      if (colNames.has(ref)) count++
    }
    if (count > 0) scores.set(tableName, count)
  }

  // Graceful fallback: no table has any of the referenced columns
  if (scores.size === 0) return

  for (const s of suggestions) {
    if (s.kind !== SuggestionKind.Table) continue
    const score = scores.get(s.label.toLowerCase())
    if (score === undefined) continue
    s.priority =
      score === referencedColumns.size
        ? SuggestionPriority.Medium // full match — below columns (High)
        : SuggestionPriority.MediumLow // partial match
  }
}

function getLastSignificantTokens(tokens: IToken[]): string[] {
  const result: string[] = []
  for (let i = tokens.length - 1; i >= 0; i--) {
    const tokenName = tokens[i]?.tokenType?.name
    if (!tokenName) continue
    if (shouldSkipToken(tokenName)) continue
    result.push(tokenName)
    if (result.length >= 2) {
      break
    }
  }
  return result
}

/**
 * Create an autocomplete provider with the given schema
 *
 * @param schema - Schema information (tables and columns)
 * @returns AutocompleteProvider instance
 *
 * @example
 * ```typescript
 * const provider = createAutocompleteProvider({
 *   tables: [{ name: "trades" }],
 *   columns: { trades: [{ name: "symbol", type: "STRING" }] },
 * });
 *
 * // Get suggestions after "SELECT "
 * const suggestions = provider.getSuggestions("SELECT  FROM trades", 7);
 * // suggestions will include "symbol" column from trades
 * ```
 */
export function createAutocompleteProvider(
  schema: SchemaInfo,
): AutocompleteProvider {
  // Normalize schema: lowercase table names for case-insensitive lookup
  const normalizedSchema: SchemaInfo = {
    tables: schema.tables,
    columns: Object.fromEntries(
      Object.entries(schema.columns).map(([tableName, cols]) => [
        tableName.toLowerCase(),
        cols,
      ]),
    ),
  }

  // Pre-build column index once so per-request ranking is fast
  const columnIndex = buildColumnIndex(normalizedSchema)

  return {
    getSuggestions(query: string, cursorOffset: number): Suggestion[] {
      // Get content assist from parser
      const {
        nextTokenTypes,
        tablesInScope,
        compactFilterTable,
        cteColumns,
        tokensBefore,
        isMidWord,
        qualifiedTableRef,
        suggestColumns,
        suggestTables,
        suggestScalarFunctions,
        suggestAggregateFunctions,
        suggestWindowFunctions,
        suggestTableValuedFunctions,
        referencedColumns,
        isConditionContext,
        contextKeywords,
        contextFunctions,
      } = getContentAssist(query, cursorOffset)

      // Merge CTE columns into the schema so getColumnsInScope() can find them
      let effectiveSchema =
        Object.keys(cteColumns).length > 0
          ? {
              ...normalizedSchema,
              columns: { ...normalizedSchema.columns, ...cteColumns },
            }
          : normalizedSchema
      if (compactFilterTable !== undefined) {
        const table = compactFilterTable.toLowerCase()
        const timestamp = normalizedSchema.tables
          .find((t) => t.name.toLowerCase() === table)
          ?.designatedTimestamp?.toLowerCase()
        const columns = normalizedSchema.columns[table] ?? []
        effectiveSchema = {
          ...normalizedSchema,
          columns: {
            [table]: columns.filter(
              (col) => col.name.toLowerCase() === timestamp,
            ),
          },
        }
      }

      // When mid-word, the last token in tokensBefore is a partial word
      // the user is still typing. It may have been captured as a table name
      // by extractTables (e.g., "FROM te" → {table: "te"}). Filter it out
      // to prevent suggesting the incomplete text back to the user.
      let effectiveTablesInScope = tablesInScope
      if (isMidWord && tokensBefore.length > 0) {
        const partialLower =
          tokensBefore[tokensBefore.length - 1].image.toLowerCase()
        const cteNameSet = new Set(Object.keys(cteColumns))
        const schemaLower = new Set(
          normalizedSchema.tables.map((t) => t.name.toLowerCase()),
        )
        effectiveTablesInScope = tablesInScope.filter((t) => {
          const lower = t.table.toLowerCase()
          return (
            lower !== partialLower ||
            cteNameSet.has(lower) ||
            schemaLower.has(lower)
          )
        })
      }

      // When the cursor is in a qualified reference (e.g., "t1." or "trades."),
      // resolve the qualifier against tablesInScope aliases/names and filter
      // so only that table's columns are suggested.
      if (qualifiedTableRef && effectiveTablesInScope.length > 1) {
        const qualifierLower = qualifiedTableRef.toLowerCase()
        const matched = effectiveTablesInScope.filter(
          (t) =>
            t.alias?.toLowerCase() === qualifierLower ||
            t.table.toLowerCase() === qualifierLower,
        )
        if (matched.length > 0) {
          effectiveTablesInScope = matched
        }
      }

      const partialPrefix =
        isMidWord && tokensBefore.length > 0
          ? tokensBefore[tokensBefore.length - 1].image.toLowerCase()
          : ""

      const namespace = qualifiedTableRef?.toLowerCase()
      const isColumnQualifier =
        suggestColumns &&
        namespace !== undefined &&
        (effectiveSchema.columns[namespace] !== undefined ||
          effectiveTablesInScope.some(
            (ref) => ref.alias?.toLowerCase() === namespace,
          ))
      if (namespace && !isColumnQualifier) {
        const prefix = namespace + "."
        const candidates = [
          ...(suggestScalarFunctions ? scalarFunctions : []),
          ...(suggestAggregateFunctions ? aggregateFunctions : []),
          ...(suggestWindowFunctions ? windowFunctions : []),
          ...(suggestTableValuedFunctions ? tableValuedFunctions : []),
        ].filter((name) => name.startsWith(prefix))
        if (candidates.length > 0) {
          return candidates
            .filter((name) => {
              if (namespace !== "information_schema" || !partialPrefix)
                return true
              const member = name.slice(prefix.length)
              return (
                member.startsWith(partialPrefix) ||
                member.endsWith(partialPrefix)
              )
            })
            .map((name) => ({
              label: name,
              kind: SuggestionKind.Function,
              insertText: name,
              priority: SuggestionPriority.Low,
            }))
        }
      }

      // If parser returned valid next tokens, use grammar-based classification
      if (nextTokenTypes.length > 0) {
        const suggestions = buildSuggestions(
          nextTokenTypes,
          effectiveSchema,
          effectiveTablesInScope,
          {
            includeColumns: suggestColumns,
            includeTables: suggestTables,
            includeScalarFunctions: suggestScalarFunctions,
            includeAggregateFunctions: suggestAggregateFunctions,
            includeWindowFunctions: suggestWindowFunctions,
            includeTableValuedFunctions: suggestTableValuedFunctions,
            isMidWord,
            partialPrefix,
          },
        )
        if (contextKeywords.length > 0) {
          const seen = new Set(suggestions.map((s) => s.label.toUpperCase()))
          for (const kw of contextKeywords) {
            if (seen.has(kw.toUpperCase())) continue
            if (
              isMidWord &&
              partialPrefix &&
              !kw.toLowerCase().startsWith(partialPrefix)
            ) {
              continue
            }
            seen.add(kw.toUpperCase())
            suggestions.push({
              label: kw,
              kind: SuggestionKind.Keyword,
              insertText: kw,
              filterText: kw.toLowerCase(),
              priority: SuggestionPriority.Medium,
            })
          }
        }
        if (contextFunctions.length > 0) {
          const seen = new Set(suggestions.map((s) => s.label.toLowerCase()))
          for (const fn of contextFunctions) {
            if (seen.has(fn)) continue
            if (isMidWord && partialPrefix && !fn.startsWith(partialPrefix)) {
              continue
            }
            seen.add(fn)
            suggestions.push({
              label: fn,
              kind: SuggestionKind.Function,
              insertText: fn,
              filterText: fn,
              priority: SuggestionPriority.Medium,
            })
          }
        }

        if (suggestTables) {
          rankTableSuggestions(suggestions, referencedColumns, columnIndex)
        }

        // In WHERE after a column, boost operators over clause keywords.
        if (isConditionContext) {
          const hasExpressionOperators = nextTokenTypes.some((t) =>
            EXPRESSION_OPERATORS.has(t.name),
          )
          if (hasExpressionOperators) {
            const effectiveTokens =
              isMidWord && tokensBefore.length > 0
                ? tokensBefore.slice(0, -1)
                : tokensBefore
            const lastToken = effectiveTokens[effectiveTokens.length - 1]
            const lastTokenName = lastToken?.tokenType?.name

            if (
              lastTokenName &&
              !SKIP_TOKENS.has(lastTokenName) &&
              !PUNCTUATION_TOKENS.has(lastTokenName) &&
              isSchemaColumn(
                lastToken.image,
                effectiveTablesInScope,
                effectiveSchema,
              )
            ) {
              for (const s of suggestions) {
                if (s.kind !== SuggestionKind.Keyword) continue
                if (s.label === "IN") {
                  s.priority = SuggestionPriority.High
                } else if (!EXPRESSION_OPERATOR_LABELS.has(s.label)) {
                  s.priority = SuggestionPriority.MediumLow
                }
              }
            }
          }
        }

        return suggestions
      }

      // Fallback: when Chevrotain returns no suggestions (malformed SQL like
      // "SELECT FROM |" where columns are missing), check if the cursor follows
      // a table-introducing keyword. If so, suggest table names directly.
      const fallbackTokens =
        isMidWord && tokensBefore.length > 0
          ? tokensBefore.slice(0, -1)
          : tokensBefore
      const [lastFallback] = getLastSignificantTokens(fallbackTokens)
      if (lastFallback && TABLE_NAME_TOKENS.has(lastFallback)) {
        const suggestions: Suggestion[] = []
        const seen = new Set<string>()
        for (const table of effectiveSchema.tables) {
          seen.add(table.name.toLowerCase())
          suggestions.push({
            label: table.name,
            kind: SuggestionKind.Table,
            insertText: table.name,
            priority: SuggestionPriority.MediumLow,
          })
        }
        // Include CTE names not in the schema. Only add tablesInScope
        // entries that are known CTE names to avoid re-suggesting partial
        // table names from the token-extracted FROM/JOIN references.
        const cteNameSet = new Set(Object.keys(cteColumns))
        for (const ref of tablesInScope) {
          const lower = ref.table.toLowerCase()
          if (cteNameSet.has(lower) && !seen.has(lower)) {
            seen.add(lower)
            suggestions.push({
              label: ref.table,
              kind: SuggestionKind.Table,
              insertText: ref.table,
              priority: SuggestionPriority.MediumLow,
            })
          }
        }
        rankTableSuggestions(suggestions, referencedColumns, columnIndex)
        return suggestions
      }

      return []
    },
  }
}
