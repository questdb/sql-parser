import { createToken, Lexer, TokenType } from "chevrotain"
import { keywords } from "../grammar/keywords"
import { dataTypes } from "../grammar/dataTypes"
import { constants } from "../grammar/constants"

// =============================================================================
// Token Category for Non-Reserved Keywords Used as Identifiers
// =============================================================================
// Chevrotain token categories let us match many keyword tokens with a single
// CONSUME(IdentifierKeyword) in the parser, avoiding a 160+ alternative OR
// that makes performSelfAnalysis() take ~35 seconds.

export const IdentifierKeyword = createToken({
  name: "IdentifierKeyword",
  pattern: Lexer.NA,
})

// Category of EVERY keyword token, reserved or not. Only the password value
// slot uses it: the server reads any token there as the password text.
export const AnyKeyword = createToken({
  name: "AnyKeyword",
  pattern: Lexer.NA,
})

// =============================================================================
// Token Generation Utilities
// =============================================================================

/**
 * Convert a keyword to PascalCase token name
 * Examples:
 *   "select" → "Select"
 *   "o3MaxLag" → "O3MaxLag"
 *   "long256" → "Long256"
 *   "data_page_size" → "DataPageSize"
 *   "timestamp_ns" → "TimestampNs"
 */
function toPascalCase(str: string): string {
  // Handle underscores: split, capitalize each part, join
  if (str.includes("_")) {
    return str
      .split("_")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
      .join("")
  }
  // Simple case: just capitalize first letter
  return str.charAt(0).toUpperCase() + str.slice(1)
}

/**
 * Create a keyword token with case-insensitive word boundary matching.
 * Uses a negative lookahead instead of \b to correctly handle Unicode
 * identifiers. JavaScript's \b only considers ASCII \w characters, so
 * "in\b" would incorrectly match the "in" prefix of "inção" (since ç
 * is non-ASCII and not in \w). The lookahead ensures the keyword is not
 * followed by any valid identifier character, including Unicode and `$`
 * (`select$x` is one identifier, SqlParser.validateIdentifier).
 */
function createKeywordToken(name: string, pattern: string): TokenType {
  return createToken({
    name,
    pattern: new RegExp(`${pattern}(?![\\w$\\u0080-\\uFFFF])`, "i"),
  })
}

/**
 * Map from token name → original SQL keyword string (uppercased).
 * Built during token generation so autocomplete doesn't need to
 * reverse-engineer keyword text from regex patterns.
 * e.g., "Select" → "SELECT", "DataPageSize" → "DATA_PAGE_SIZE"
 */
export const TOKEN_NAME_TO_KEYWORD = new Map<string, string>()

/**
 * Generate tokens from a list of keywords
 * Returns a Map of tokenName → TokenType
 */
function generateTokensFromList(
  list: readonly string[],
): Map<string, TokenType> {
  const tokenMap = new Map<string, TokenType>()

  for (const item of list) {
    const name = toPascalCase(item)
    // Skip if already exists (handles duplicates across lists)
    if (!tokenMap.has(name)) {
      tokenMap.set(name, createKeywordToken(name, item))
      TOKEN_NAME_TO_KEYWORD.set(name, item.toUpperCase())
    }
  }

  return tokenMap
}

// =============================================================================
// Auto-generated Tokens from Grammar Arrays
// =============================================================================

// Generate tokens from each grammar category
const keywordTokenMap = generateTokensFromList(keywords)
const dataTypeTokenMap = generateTokensFromList(dataTypes)
const constantTokenMap = generateTokensFromList(constants)

// Merge all into a single map (keywords first, then dataTypes, then constants)
// Later entries don't override earlier ones (duplicates handled by generateTokensFromList)
const allGeneratedTokens = new Map<string, TokenType>([
  ...keywordTokenMap,
  ...dataTypeTokenMap,
  ...constantTokenMap,
])

// =============================================================================
// Assign IdentifierKeyword category to non-reserved keyword tokens
// =============================================================================
// These tokens can be used as unquoted identifiers (table names, column names,
// aliases, CTE names, etc.). This matches QuestDB's Java parser behavior where
// only ~61 keywords are reserved and everything else is non-reserved.
//
// Reserved keywords NOT included (would cause parsing ambiguity):
//   Structural:  Select, From, Where, As, With, Exists, Into,
//                Values, Set, Table, To, Declare, Rename
//   Joins:       Join, Outer, On
//   Operators:   And, Or, Not, In, Between, Like, Ilike, Is
//   Expressions: Case, End, Cast, True, False, Null, NaN,
//                All, Any, Distinct, Over
//   Clauses:     Order, Asc, Desc, Limit, Sample,
//                Union, Intersect, Except, Lock
// (IS / ILIKE / DECLARE are still accepted as column names in columnDefinition;
// join / clause words are in CLAUSE_IDENTIFIER_KEYWORD_NAMES.)

/**
 * Join / clause / statement words that the server does not reserve
 * (SqlKeywords.KEYWORDS): usable as identifiers (`CREATE TABLE t (left INT,
 * by BYTE, when LONG)`, `t.window`, `SELECT x lt FROM t`). Parser alias gates
 * keep them from being taken as implicit aliases where they start a join /
 * clause / statement. toSql still quotes them and the formatter does not treat
 * them as operands (`THEN -1` keeps its unary minus).
 */
export const CLAUSE_IDENTIFIER_KEYWORD_NAMES: ReadonlySet<string> =
  new globalThis.Set([
    "Left",
    "Right",
    "Full",
    "Inner",
    "Cross",
    "Asof",
    "Lt",
    "Splice",
    "Horizon",
    "Window",
    "By",
    "Group",
    "When",
    "Then",
    "Else",
    "Details",
    "Repair",
    "Unpivot",
    "Pivot",
    "Show",
    "Copy",
    "Truncate",
    "Vacuum",
    "Grant",
    "Revoke",
    "If",
    "Include",
    "Respect",
    "For",
  ])

export const IDENTIFIER_KEYWORD_NAMES = new globalThis.Set([
  // Data type keywords
  "Symbol",
  "Timestamp",
  "Date",
  "Time",
  "Int",
  "Integer",
  "Long",
  "Long128",
  "Long256",
  "Short",
  "Byte",
  "Float",
  "Double",
  "Boolean",
  "String",
  "Char",
  "Binary",
  "Uuid",
  "Ipv4",
  "Geohash",
  "Varchar",
  "Decimal",
  "Interval",
  "TimestampNs",
  // Common identifier-like keywords
  "Index",
  "Key",
  "Column",
  "Type",
  "Level",
  "Offset",
  "First",
  "Volume",
  "Start",
  "Current",
  "User",
  "Users",
  "Public",
  "Default",
  "View",
  // Time units (from grammar/constants.ts)
  "Hour",
  "Day",
  "Week",
  "Month",
  "Year",
  "Days",
  "Hours",
  "Months",
  "Weeks",
  "Years",
  "Minute",
  "Minutes",
  "Second",
  "Seconds",
  "Millisecond",
  "Milliseconds",
  "Microsecond",
  "Microseconds",
  "Nanosecond",
  "Nanoseconds",
  "Century",
  "Decade",
  "Millennium",
  "Quarter",
  "Dow",
  "Doy",
  "Epoch",
  "Isodow",
  "Isoyear",
  // Function name keywords
  "Replace",
  "Tables",
  "Format",
  "Header",
  "Query",
  "Enable",
  "Disable",
  "None",
  "Error",
  "System",
  "Http",
  // Entity/config keywords
  "Account",
  "Accounts",
  "Service",
  "Token",
  "Rest",
  "Password",
  "Partition",
  "Partitions",
  "PartitionBy",
  "Dedup",
  "Deduplicate",
  "Skip",
  "Wal",
  "Bypass",
  "Batch",
  "No",
  "Groups",
  "Assume",
  "Database",
  "Backup",
  "Foreign",
  "Primary",
  "References",
  "Cascade",
  "Capacity",
  "Cancel",
  "Prevailing",
  "Range",
  "Writer",
  "Materialized",
  "Snapshot",
  "Unlock",
  "Refresh",
  // ALTER TABLE sub-operations
  "Add",
  "Attach",
  "Detach",
  "Convert",
  "Remove",
  "Squash",
  "Suspend",
  "Resume",
  "Release",
  // ALTER TABLE ... COMPACT [BASE | RESIDUAL] (Enterprise); not reserved on
  // the server, which has tables named `residual` in its own tests.
  "Compact",
  "Residual",
  // COPY/export parameters
  "Parquet",
  "ParquetVersion",
  "Abort",
  "Alias",
  "Base",
  "Complete",
  "CompressionCodec",
  "CompressionLevel",
  "DataPageSize",
  "Delimiter",
  "Exit",
  "Ignore",
  "Option",
  "Param",
  "Prepare",
  "RowGroupSize",
  "SkipRow",
  "SkipColumn",
  "Verification",
  // CREATE TABLE / DDL config
  "Atomic",
  "CommitLag",
  "Delay",
  "External",
  "Incremental",
  "MaxUncommittedRows",
  "O3MaxLag",
  "Ttl",
  "Deferred",
  // SHOW sub-keywords
  "Columns",
  "Keys",
  "List",
  "Parameters",
  "Permissions",
  "Datestyle",
  "DefaultTransactionReadOnly",
  "Keep",
  "Maps",
  "MaxIdentifierLength",
  "SearchPath",
  "ServerVersion",
  "ServerVersionNum",
  "StandardConformingStrings",
  "StatisticsEnabled",
  "Txn",
  "Within",
  // Config/metadata
  "Calendar",
  "Checkpoint",
  "Cumulative",
  "Isolation",
  "Jwk",
  "Length",
  "Manual",
  "Nocache",
  "Observation",
  "Overridable",
  "Audited",
  "Owned",
  "Period",
  "Reindex",
  "Tolerance",
  "Transaction",
  "TransactionIsolation",
  "Transient",
  "Zone",
  // Compression codecs
  "RawArrayEncoding",
  "Uncompressed",
  "Snappy",
  "Gzip",
  "Lz4",
  "Zstd",
  "Lz4Raw",
  "Brotli",
  "Lzo",
  // Parquet encoding names
  "Plain",
  "RleDictionary",
  "DeltaBinaryPacked",
  "DeltaLengthByteArray",
  // Other non-reserved keywords
  "Compile",
  "Delete",
  "Upsert",
  "Cache",
  "Exclusive",
  "Immediate",
  "Only",
  "Align",
  "Latest",
  "Cold",
  "Force",
  "Manager",
  "Refresher",
  // New constants that can be used as identifiers
  "Ilp",
  "Native",
  "Local",
  "Remote",
  "Pgwire",
  "Storage",
  "Policy",
  "Cadence",
  "Lttb",
  "M4",
  "Minmax",
  "Sdt",
  "Uniform",
  // Window frame keywords
  "Row",
  "Rows",
  "Preceding",
  "Following",
  "Unbounded",
  "Exclude",
  "Others",
  "Ties",
  "Nulls",
  // SAMPLE BY keywords
  "Fill",
  "Every",
  "Prev",
  "Linear",
  "Step",
  // LATERAL / UNNEST related
  "Lateral",
  "Ordinality",
  "BloomFilter",
  "BloomFilterColumns",
  "BloomFilterFpp",
  "Rebase",
  "Stats",
  "Switch",
  "Role",
  "Status",
  "Replica",
  // REPLICATE TO, SET REPLICATION TO and RESTORE TABLE (Enterprise); not
  // reserved on the server, which takes REPLICATE as a column name.
  "Replicate",
  "Replication",
  "Restore",
  // REPLICATE TO (...) WITHOUT HA and BACKUP FORGET INSTANCE (Enterprise)
  "Without",
  "Ha",
  "Forget",
  "Instance",
  "Timeout",
  "Expire",
  "Cleanup",
  "Highest",
  "Lowest",
  "Live",
  "Flush",
  "Anchor",
  "Beginning",
  "Memory",
  "Unlimited",
  // Resource group words (#33): column names in query_activity() and friends
  "MemoryLimit",
  "CpuWeight",
  "MaxActiveQueries",
  "MaxQueuedQueries",
  "QueueTimeout",
  "Mapping",
  "Priority",
  "Resource",
  "Unset",
  // CREATE VIEW ... WITH AUDIT (Enterprise)
  "Audit",
  // GRANT permission-name words (SQL ENGINE ADMIN, SETTINGS, ...)
  "Admin",
  "Engine",
  "Settings",
  "Sql",
  "Daily",
  "Expression",
  "Posting",
  "PostingDelta",
  "PostingEf",
  "Delta",
  "Ef",
  "ByteStreamSplit",
  // ARRAY constructor; still usable as an identifier
  "Array",
  // PG type aliases (ColumnType.nameTypeMap); not reserved on the server
  "Bigint",
  "Bytea",
  "Real",
  "Regclass",
  "Regprocedure",
  "Smallint",
  "Text",
  "Bitmap",
  "Schema",
  "Acl",
  "Views",
  "MaterializedViews",
  "ServiceAccounts",
  // CREATE LIVE VIEW ... START FROM NOW (same word as the now() function)
  "Now",
  // GROUP BY / SAMPLE BY grouping sets (questdb#6853). Not reserved on the
  // server: grouping syntax only when `(` (ROLLUP/CUBE) or SETS (GROUPING)
  // follows, so they stay usable as column/table names and grouping(x).
  "Cube",
  "Grouping",
  "Rollup",
  "Sets",
  // <expr> AT TIME ZONE '<tz>' and DOUBLE PRECISION (ExpressionParser); not
  // reserved on the server.
  "At",
  "Precision",
  // PG session statements (BEGIN/COMMIT/ROLLBACK, DEALLOCATE, DISCARD/CLOSE/
  // UNLISTEN/RESET): statement-start words on the server, not reserved.
  "Begin",
  "Close",
  "Commit",
  "Deallocate",
  "Discard",
  "Reset",
  "Rollback",
  "Unlisten",
  ...CLAUSE_IDENTIFIER_KEYWORD_NAMES,
])

for (const token of allGeneratedTokens.values()) {
  token.CATEGORIES = [...(token.CATEGORIES ?? []), AnyKeyword]
}

for (const name of IDENTIFIER_KEYWORD_NAMES) {
  const token = allGeneratedTokens.get(name)
  if (token) {
    // Add IdentifierKeyword to this token's categories
    if (!token.CATEGORIES) {
      token.CATEGORIES = [IdentifierKeyword]
    } else {
      token.CATEGORIES.push(IdentifierKeyword)
    }
  }
}

// =============================================================================
// Token Exports
// =============================================================================

/**
 * All keyword tokens as a Map (name → token)
 * Use this for dynamic access or iteration
 */
export const keywordTokens = allGeneratedTokens

/**
 * All keyword tokens as an array (for Lexer construction)
 * Order doesn't matter for keywords since they use word boundaries
 */
export const keywordTokenArray: TokenType[] = Array.from(
  allGeneratedTokens.values(),
)

// =============================================================================
// Named Exports for Parser Usage
// The parser needs direct references to tokens like `Select`, `From`, etc.
// =============================================================================

// Extract tokens from the map with proper typing
function getToken(name: string): TokenType {
  const token = allGeneratedTokens.get(name)
  if (!token) {
    throw new globalThis.Error(`Token ${name} not found in generated tokens`)
  }
  return token
}

// Keywords (from grammar/keywords.ts)
export const Abort = getToken("Abort")
export const Begin = getToken("Begin")
export const Close = getToken("Close")
export const Commit = getToken("Commit")
export const Deallocate = getToken("Deallocate")
export const Discard = getToken("Discard")
export const Reset = getToken("Reset")
export const Rollback = getToken("Rollback")
export const Unlisten = getToken("Unlisten")
export const Account = getToken("Account")
export const Accounts = getToken("Accounts")
export const Add = getToken("Add")
export const Alias = getToken("Alias")
export const Align = getToken("Align")
export const All = getToken("All")
export const Alter = getToken("Alter")
export const And = getToken("And")
export const Any = getToken("Any")
export const ArrayType = getToken("Array")
export const As = getToken("As")
export const Asof = getToken("Asof")
export const Assume = getToken("Assume")
export const Attach = getToken("Attach")
export const Atomic = getToken("Atomic")
export const Backup = getToken("Backup")
export const Base = getToken("Base")
export const Batch = getToken("Batch")
export const Between = getToken("Between")
export const BloomFilter = getToken("BloomFilter")
export const BloomFilterColumns = getToken("BloomFilterColumns")
export const BloomFilterFpp = getToken("BloomFilterFpp")
export const By = getToken("By")
export const Bypass = getToken("Bypass")
export const Cache = getToken("Cache")
export const Calendar = getToken("Calendar")
export const Cancel = getToken("Cancel")
export const Capacity = getToken("Capacity")
export const Cascade = getToken("Cascade")
export const Case = getToken("Case")
export const Cast = getToken("Cast")
export const Checkpoint = getToken("Checkpoint")
export const Column = getToken("Column")
export const Columns = getToken("Columns")
export const Compact = getToken("Compact")
export const Compile = getToken("Compile")
export const Complete = getToken("Complete")
export const CompressionCodec = getToken("CompressionCodec")
export const CompressionLevel = getToken("CompressionLevel")
export const CommitLag = getToken("CommitLag")
export const Convert = getToken("Convert")
export const Copy = getToken("Copy")
export const Create = getToken("Create")
export const Cross = getToken("Cross")
export const Cumulative = getToken("Cumulative")
export const Current = getToken("Current")
export const DataPageSize = getToken("DataPageSize")
export const Database = getToken("Database")
export const Datestyle = getToken("Datestyle")
export const Declare = getToken("Declare")
export const Dedup = getToken("Dedup")
export const Deduplicate = getToken("Deduplicate")
export const Default = getToken("Default")
export const DefaultTransactionReadOnly = getToken("DefaultTransactionReadOnly")
export const Deferred = getToken("Deferred")
export const Delay = getToken("Delay")
export const Delete = getToken("Delete")
export const DeltaBinaryPacked = getToken("DeltaBinaryPacked")
export const DeltaLengthByteArray = getToken("DeltaLengthByteArray")
export const Delimiter = getToken("Delimiter")
export const Detach = getToken("Detach")
export const Details = getToken("Details")
export const Disable = getToken("Disable")
export const Distinct = getToken("Distinct")
export const Drop = getToken("Drop")
export const Else = getToken("Else")
export const Enable = getToken("Enable")
export const End = getToken("End")
export const Error = getToken("Error")
export const Every = getToken("Every")
export const Except = getToken("Except")
export const Exclude = getToken("Exclude")
export const Exclusive = getToken("Exclusive")
export const Exists = getToken("Exists")
export const Exit = getToken("Exit")
export const Explain = getToken("Explain")
export const External = getToken("External")
export const Fill = getToken("Fill")
export const First = getToken("First")
export const Following = getToken("Following")
export const For = getToken("For")
export const Foreign = getToken("Foreign")
export const Format = getToken("Format")
export const From = getToken("From")
export const Full = getToken("Full")
export const Grant = getToken("Grant")
export const Group = getToken("Group")
export const Groups = getToken("Groups")
export const Header = getToken("Header")
export const Horizon = getToken("Horizon")
export const Http = getToken("Http")
export const If = getToken("If")
export const Ignore = getToken("Ignore")
export const Ilike = getToken("Ilike")
export const Immediate = getToken("Immediate")
export const In = getToken("In")
export const Include = getToken("Include")
export const Index = getToken("Index")
export const Inner = getToken("Inner")
export const Insert = getToken("Insert")
export const Incremental = getToken("Incremental")
export const Intersect = getToken("Intersect")
export const Into = getToken("Into")
export const Is = getToken("Is")
export const Isolation = getToken("Isolation")
export const Jwk = getToken("Jwk")
export const Join = getToken("Join")
export const Keep = getToken("Keep")
export const Key = getToken("Key")
export const Keys = getToken("Keys")
export const Lateral = getToken("Lateral")
export const Latest = getToken("Latest")
export const Left = getToken("Left")
export const Length = getToken("Length")
export const Level = getToken("Level")
export const Like = getToken("Like")
export const Limit = getToken("Limit")
export const List = getToken("List")
export const Lock = getToken("Lock")
export const Lt = getToken("Lt")
export const Maps = getToken("Maps")
export const Materialized = getToken("Materialized")
export const Manual = getToken("Manual")
export const MaxIdentifierLength = getToken("MaxIdentifierLength")
export const MaxUncommittedRows = getToken("MaxUncommittedRows")
export const No = getToken("No")
export const Nocache = getToken("Nocache")
export const Not = getToken("Not")
export const Nulls = getToken("Nulls")
export const O3MaxLag = getToken("O3MaxLag")
export const Observation = getToken("Observation")
export const Offset = getToken("Offset")
export const On = getToken("On")
export const Only = getToken("Only")
export const Option = getToken("Option")
export const Or = getToken("Or")
export const Order = getToken("Order")
export const Ordinality = getToken("Ordinality")
export const Others = getToken("Others")
export const Outer = getToken("Outer")
export const Over = getToken("Over")
export const Overridable = getToken("Overridable")
export const Audited = getToken("Audited")
export const Owned = getToken("Owned")
export const Param = getToken("Param")
export const Parameters = getToken("Parameters")
export const Parquet = getToken("Parquet")
export const Native = getToken("Native")
export const ParquetVersion = getToken("ParquetVersion")
export const PartitionBy = getToken("PartitionBy")
export const Partition = getToken("Partition")
export const Partitions = getToken("Partitions")
export const Password = getToken("Password")
export const Period = getToken("Period")
export const Permissions = getToken("Permissions")
export const Pivot = getToken("Pivot")
export const Plain = getToken("Plain")
export const Prepare = getToken("Prepare")
export const Preceding = getToken("Preceding")
export const Prevailing = getToken("Prevailing")
export const Primary = getToken("Primary")
export const Public = getToken("Public")
export const Query = getToken("Query")
export const Range = getToken("Range")
export const References = getToken("References")
export const Refresh = getToken("Refresh")
export const Release = getToken("Release")
export const Reindex = getToken("Reindex")
export const Remove = getToken("Remove")
export const Rename = getToken("Rename")
export const Repair = getToken("Repair")
export const Replace = getToken("Replace")
export const Residual = getToken("Residual")
export const Rest = getToken("Rest")
export const Respect = getToken("Respect")
export const Resume = getToken("Resume")
export const Revoke = getToken("Revoke")
export const Right = getToken("Right")
export const RleDictionary = getToken("RleDictionary")
export const Row = getToken("Row")
export const RowGroupSize = getToken("RowGroupSize")
export const Rows = getToken("Rows")
export const Sample = getToken("Sample")
export const SearchPath = getToken("SearchPath")
export const ServerVersion = getToken("ServerVersion")
export const ServerVersionNum = getToken("ServerVersionNum")
export const Select = getToken("Select")
export const Service = getToken("Service")
export const Set = getToken("Set")
export const Show = getToken("Show")
export const Skip = getToken("Skip")
export const SkipColumn = getToken("SkipColumn")
export const SkipRow = getToken("SkipRow")
export const Snapshot = getToken("Snapshot")
export const Splice = getToken("Splice")
export const Squash = getToken("Squash")
export const StandardConformingStrings = getToken("StandardConformingStrings")
export const Step = getToken("Step")
export const Start = getToken("Start")
export const StatisticsEnabled = getToken("StatisticsEnabled")
export const Suspend = getToken("Suspend")
export const System = getToken("System")
export const Table = getToken("Table")
export const Tables = getToken("Tables")
export const Then = getToken("Then")
export const Ties = getToken("Ties")
export const Time = getToken("Time")
export const To = getToken("To")
export const Token = getToken("Token")
export const Tolerance = getToken("Tolerance")
export const Transaction = getToken("Transaction")
export const TransactionIsolation = getToken("TransactionIsolation")
export const Transient = getToken("Transient")
export const Truncate = getToken("Truncate")
export const Ttl = getToken("Ttl")
export const Txn = getToken("Txn")
export const Type = getToken("Type")
export const Unbounded = getToken("Unbounded")
export const Union = getToken("Union")
export const Unlock = getToken("Unlock")
export const Unlimited = getToken("Unlimited")
export const Unnest = getToken("Unnest")
export const Unpivot = getToken("Unpivot")
export const Update = getToken("Update")
export const Upsert = getToken("Upsert")
export const User = getToken("User")
export const Users = getToken("Users")
export const Vacuum = getToken("Vacuum")
export const Values = getToken("Values")
export const Verification = getToken("Verification")
export const View = getToken("View")
export const Volume = getToken("Volume")
export const Wal = getToken("Wal")
export const When = getToken("When")
export const Where = getToken("Where")
export const Window = getToken("Window")
export const With = getToken("With")
export const Within = getToken("Within")
export const Writer = getToken("Writer")
export const Zone = getToken("Zone")
export const RawArrayEncoding = getToken("RawArrayEncoding")
export const Uncompressed = getToken("Uncompressed")
export const Snappy = getToken("Snappy")
export const Gzip = getToken("Gzip")
export const Lz4 = getToken("Lz4")
export const Zstd = getToken("Zstd")
export const Lz4Raw = getToken("Lz4Raw")
export const Brotli = getToken("Brotli")
export const Lzo = getToken("Lzo")

// Storage policy keywords / constants
export const Storage = getToken("Storage")
export const Subsample = getToken("Subsample")
export const Policy = getToken("Policy")
export const Local = getToken("Local")
export const Remote = getToken("Remote")

// GROUP BY / SAMPLE BY grouping sets
export const Cube = getToken("Cube")
export const Grouping = getToken("Grouping")
export const Rollup = getToken("Rollup")
export const Sets = getToken("Sets")

// AT TIME ZONE, DOUBLE PRECISION
export const At = getToken("At")
export const Precision = getToken("Precision")

// Data types (from grammar/dataTypes.ts)
export const Binary = getToken("Binary")
export const Boolean = getToken("Boolean")
export const Byte = getToken("Byte")
export const Char = getToken("Char")
export const Date = getToken("Date")
export const Decimal = getToken("Decimal")
export const Double = getToken("Double")
export const Float = getToken("Float")
export const Geohash = getToken("Geohash")
export const Int = getToken("Int")
export const Integer = getToken("Integer")
export const Interval = getToken("Interval")
export const Ipv4 = getToken("Ipv4")
export const Long = getToken("Long")
export const Long128 = getToken("Long128")
export const Long256 = getToken("Long256")
export const Short = getToken("Short")
export const String = getToken("String")
export const Symbol = getToken("Symbol")
export const Timestamp = getToken("Timestamp")
export const TimestampNs = getToken("TimestampNs")
export const Uuid = getToken("Uuid")
export const Varchar = getToken("Varchar")
export const Bigint = getToken("Bigint")
export const Bytea = getToken("Bytea")
export const Real = getToken("Real")
export const Regclass = getToken("Regclass")
export const Regprocedure = getToken("Regprocedure")
export const Smallint = getToken("Smallint")
export const Text = getToken("Text")

// Constants (from grammar/constants.ts)
export const True = getToken("True")
export const False = getToken("False")
export const Null = getToken("Null")
export const NaN = getToken("Nan")
export const None = getToken("None")
export const Prev = getToken("Prev")
export const Linear = getToken("Linear")

// Sort direction (from grammar/constants.ts)
export const Asc = getToken("Asc")
export const Desc = getToken("Desc")

// Time units (from grammar/constants.ts)
export const Hour = getToken("Hour")
export const Hours = getToken("Hours")
export const Day = getToken("Day")
export const Days = getToken("Days")
export const Week = getToken("Week")
export const Weeks = getToken("Weeks")
export const Month = getToken("Month")
export const Months = getToken("Months")
export const Year = getToken("Year")
export const Years = getToken("Years")
export const Minute = getToken("Minute")
export const Minutes = getToken("Minutes")
export const Second = getToken("Second")
export const Seconds = getToken("Seconds")
export const Millisecond = getToken("Millisecond")
export const Milliseconds = getToken("Milliseconds")
export const Microsecond = getToken("Microsecond")
export const Microseconds = getToken("Microseconds")
export const Nanosecond = getToken("Nanosecond")
export const Nanoseconds = getToken("Nanoseconds")
export const Century = getToken("Century")
export const Decade = getToken("Decade")
export const Millennium = getToken("Millennium")
export const Quarter = getToken("Quarter")
export const Dow = getToken("Dow")
export const Doy = getToken("Doy")
export const Epoch = getToken("Epoch")
export const Isodow = getToken("Isodow")
export const Isoyear = getToken("Isoyear")
export const Rebase = getToken("Rebase")
export const Stats = getToken("Stats")
export const Switch = getToken("Switch")
export const Role = getToken("Role")
export const Status = getToken("Status")
export const Replica = getToken("Replica")
export const Replicate = getToken("Replicate")
export const Replication = getToken("Replication")
export const Restore = getToken("Restore")
export const Without = getToken("Without")
export const Ha = getToken("Ha")
export const Forget = getToken("Forget")
export const Instance = getToken("Instance")
export const Timeout = getToken("Timeout")
export const Expire = getToken("Expire")
export const Cleanup = getToken("Cleanup")
export const Cold = getToken("Cold")
export const Force = getToken("Force")
export const Manager = getToken("Manager")
export const Refresher = getToken("Refresher")
export const Highest = getToken("Highest")
export const Lowest = getToken("Lowest")
export const Live = getToken("Live")
export const Flush = getToken("Flush")
export const Anchor = getToken("Anchor")
export const Beginning = getToken("Beginning")
export const Now = getToken("Now")
export const Memory = getToken("Memory")
export const Resource = getToken("Resource")
export const Unset = getToken("Unset")
export const Audit = getToken("Audit")
export const Mapping = getToken("Mapping")
export const Priority = getToken("Priority")
export const MemoryLimit = getToken("MemoryLimit")
export const CpuWeight = getToken("CpuWeight")
export const MaxActiveQueries = getToken("MaxActiveQueries")
export const MaxQueuedQueries = getToken("MaxQueuedQueries")
export const QueueTimeout = getToken("QueueTimeout")
export const Daily = getToken("Daily")
export const Expression = getToken("Expression")
export const Posting = getToken("Posting")
export const ByteStreamSplit = getToken("ByteStreamSplit")
export const PostingDelta = getToken("PostingDelta")
export const PostingEf = getToken("PostingEf")
export const Delta = getToken("Delta")
export const Ef = getToken("Ef")
export const Bitmap = getToken("Bitmap")
