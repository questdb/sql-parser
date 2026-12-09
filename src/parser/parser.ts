import {
  CstParser,
  type TokenType,
  type IToken,
  NoViableAltException,
  EarlyExitException,
  tokenMatcher,
  EOF,
} from "chevrotain"

// Chevrotain internal members not exposed in the public API types.
// Used for custom error recovery and token position tracking.
interface CstParserInternals {
  currIdx: number
  SAVE_ERROR(error: Error): Error
  findReSyncTokenType(): TokenType
}
import {
  allTokens,
  tokenize,
  Select,
  From,
  Where,
  As,
  Comma,
  Star,
  Identifier,
  QuotedIdentifier,
  StringLiteral,
  NumberLiteral,
  LParen,
  RParen,
  And,
  Or,
  Not,
  Equals,
  NotEquals,
  LessThan,
  LessThanOrEqual,
  GreaterThan,
  GreaterThanOrEqual,
  Dot,
  Semicolon,
  Sample,
  By,
  DurationLiteral,
  Latest,
  On,
  Partition,
  Limit,
  Any,
  Order,
  Asc,
  Desc,
  Group,
  Join,
  Inner,
  Left,
  Right,
  Full,
  Outer,
  Cross,
  Asof,
  Lt,
  Splice,
  Insert,
  Into,
  Values,
  Update,
  Set,
  Create,
  Table,
  Tables,
  Drop,
  Alter,
  True,
  False,
  Null,
  In,
  Between,
  Like,
  Is,
  Case,
  When,
  Then,
  Else,
  End,
  Distinct,
  All,
  Union,
  Except,
  Intersect,
  Cast,
  With,
  If,
  Exists,
  Truncate,
  Rename,
  To,
  Show,
  Columns,
  Partitions,
  Explain,
  Bypass,
  Wal,
  None,
  Hour,
  Day,
  Week,
  Month,
  Year,
  Ttl,
  Hours,
  Days,
  Weeks,
  Months,
  Years,
  Minute,
  Minutes,
  Second,
  Seconds,
  Millisecond,
  Milliseconds,
  Microsecond,
  Microseconds,
  Nanosecond,
  Nanoseconds,
  Dedup,
  Deduplicate,
  Upsert,
  Skip,
  Keys,
  Add,
  Attach,
  Detach,
  Squash,
  Cache,
  Nocache,
  List,
  Assume,
  Service,
  Account,
  Accounts,
  Cancel,
  Query,
  Token,
  Jwk,
  Keep,
  Key,
  Rest,
  Password,
  Public,
  No,
  Enable,
  Disable,
  Transient,
  Isolation,
  Level,
  Only,
  Datestyle,
  DefaultTransactionReadOnly,
  Maps,
  MaxIdentifierLength,
  SearchPath,
  ServerVersionNum,
  StandardConformingStrings,
  TransactionIsolation,
  Declare,
  Exit,
  Copy,
  Grant,
  Revoke,
  Permissions,
  Option,
  Verification,
  ServerVersion,
  Parameters,
  Users,
  Groups,
  Remove,
  Checkpoint,
  Snapshot,
  Prepare,
  Complete,
  Release,
  Vacuum,
  Rebase,
  Resume,
  Transaction,
  Txn,
  Param,
  Atomic,
  Batch,
  O3MaxLag,
  Owned,
  PartitionBy,
  RawArrayEncoding,
  SkipRow,
  SkipColumn,
  Uncompressed,
  Snappy,
  Gzip,
  Lz4,
  Zstd,
  Lz4Raw,
  Brotli,
  Lzo,
  Header,
  Delimiter,
  Format,
  Native,
  Error,
  Abort,
  Begin,
  Close,
  Commit,
  Deallocate,
  Discard,
  Reset,
  Rollback,
  Unlisten,
  StatisticsEnabled,
  Stats,
  Primary,
  Switch,
  Role,
  Status,
  Replica,
  Replicate,
  Replication,
  Restore,
  Without,
  Ha,
  Forget,
  Instance,
  Timeout,
  Expire,
  Cleanup,
  Cold,
  Force,
  Manager,
  Refresher,
  Highest,
  Lowest,
  Live,
  Flush,
  Anchor,
  Beginning,
  Now,
  Memory,
  Resource,
  Unset,
  Audit,
  Mapping,
  Priority,
  MemoryLimit,
  CpuWeight,
  MaxActiveQueries,
  MaxQueuedQueries,
  QueueTimeout,
  Daily,
  Expression,
  Posting,
  ByteStreamSplit,
  PostingDelta,
  PostingEf,
  ArrayType,
  Bigint,
  Bytea,
  Real,
  Regclass,
  Regprocedure,
  Smallint,
  Text,
  Delta,
  Ef,
  Bitmap,
  CompressionCodec,
  CompressionLevel,
  Capacity,
  RowGroupSize,
  DataPageSize,
  ParquetVersion,
  Zone,
  At,
  Precision,
  Period,
  Length,
  Delay,
  Incremental,
  Pivot,
  For,
  Align,
  Calendar,
  Observation,
  Fill,
  Reindex,
  Replace,
  Lock,
  Exclusive,
  VariableReference,
  BindVariable,
  ColonEquals,
  RegexMatch,
  RegexNotMatch,
  RegexNotEquals,
  Concat,
  DoubleColon,
  IPv4ContainedBy,
  IPv4ContainedByOrEqual,
  IPv4Contains,
  IPv4ContainsOrEqual,
  Plus,
  Minus,
  Divide,
  Modulo,
  Ilike,
  // Data type keywords that can be used as identifiers
  Symbol,
  Timestamp,
  Date,
  Time,
  Int,
  Integer,
  Long,
  Long128,
  Long256,
  Short,
  Byte,
  Float,
  Double,
  Boolean,
  String,
  Char,
  Binary,
  Uuid,
  Ipv4,
  Geohash,
  Varchar,
  Decimal,
  Interval,
  TimestampNs,
  // Other keywords commonly used as identifiers
  Index,
  Column,
  Type,
  Offset,
  First,
  Volume,
  Start,
  Current,
  Row,
  User,
  View,
  Tolerance,
  Materialized,
  Refresh,
  Every,
  Immediate,
  Manual,
  Deferred,
  Base,
  Range,
  Over,
  Rows,
  Preceding,
  Following,
  Unbounded,
  BitAnd,
  BitXor,
  BitOr,
  Within,
  Overridable,
  Audited,
  LBracket,
  RBracket,
  Colon,
  Suspend,
  Convert,
  Include,
  GeohashBinaryLiteral,
  GeohashLiteral,
  AtSign,
  MalformedDurationLiteral,
  AnyKeyword,
  HexLiteral,
  FloatLiteral,
  EscapeStringLiteral,
  LongLiteral,
  DecimalLiteral,
  Window,
  Horizon,
  Step,
  Ignore,
  Respect,
  Nulls,
  Exclude,
  Cumulative,
  Others,
  Ties,
  Database,
  Backup,
  Prevailing,
  NaN,
  External,
  Alias,
  Compile,
  Lateral,
  Unlimited,
  Unnest,
  Ordinality,
  // PARQUET clause tokens
  Parquet,
  BloomFilter,
  BloomFilterColumns,
  BloomFilterFpp,
  Plain,
  RleDictionary,
  DeltaBinaryPacked,
  DeltaLengthByteArray,
  Default,
  // Storage policy tokens
  Storage,
  Subsample,
  Cube,
  Grouping,
  Rollup,
  Sets,
  Policy,
  Local,
  Remote,
  // ALTER TABLE ... COMPACT tokens (Enterprise cold storage)
  Compact,
  Residual,
  IdentifierKeyword,
} from "./lexer"

// Types the server accepts in a typed literal `<type> '<string>'`
// (ExpressionParser.processPgTimestampCast + cannotCastTo): BOOLEAN..LONG256,
// UUID, IPv4, VARCHAR, DECIMAL, plus nameTypeMap aliases.
// Non-reserved words (server SqlKeywords.KEYWORDS does not list them) that
// start a join, a clause or a statement: never taken as an implicit (no AS)
// alias. Join/clause words mirror the server's tableAliasStop; the statement
// starters keep `... FROM t\nSHOW TABLES` a statement boundary as before.
export const ALIAS_STOP_STATEMENT_TOKENS: ReadonlySet<TokenType> =
  new globalThis.Set([Show, Copy, Truncate, Vacuum, Grant, Revoke, Declare])
const TABLE_ALIAS_STOP_TOKENS: ReadonlySet<TokenType> = new globalThis.Set([
  ...ALIAS_STOP_STATEMENT_TOKENS,
  Left,
  Right,
  Full,
  Inner,
  Cross,
  Asof,
  Lt,
  Splice,
  Horizon,
  Window,
  Group,
  Pivot,
])
// Server columnAliasStop: FROM , OVER UNION EXCEPT INTERSECT ) ; FOR
const COLUMN_ALIAS_STOP_TOKENS: ReadonlySet<TokenType> = new globalThis.Set([
  ...ALIAS_STOP_STATEMENT_TOKENS,
  For,
])

// Content assist ignores GATEs: the implicit-alias stops above, keyed by the
// rule whose `identifier` subrule is the alias (tableRef / selectItem /
// pivotAggregation only call `identifier` for aliases).
export const IMPLICIT_ALIAS_STOP_TOKENS: ReadonlyMap<
  string,
  ReadonlySet<TokenType>
> = new Map([
  ["tableRef", TABLE_ALIAS_STOP_TOKENS],
  ["unnestClause", TABLE_ALIAS_STOP_TOKENS],
  ["selectItem", COLUMN_ALIAS_STOP_TOKENS],
  ["pivotAggregation", COLUMN_ALIAS_STOP_TOKENS],
])

const TYPED_LITERAL_TYPE_TOKENS: ReadonlySet<TokenType> = new globalThis.Set([
  Boolean,
  Byte,
  Short,
  Char,
  Int,
  Integer,
  Long,
  Date,
  Timestamp,
  TimestampNs,
  Float,
  Double,
  String,
  Symbol,
  Long256,
  Uuid,
  Ipv4,
  Varchar,
  Decimal,
  Text,
  Smallint,
  Bigint,
  Real,
  Bytea,
])

// Quoted tokens end on their own (no gluing across them).
const QUOTED_TOKEN_NAMES: ReadonlySet<string> = new globalThis.Set([
  "StringLiteral",
  "QuotedIdentifier",
  "EscapeStringLiteral",
])

class QuestDBParser extends CstParser {
  constructor(config?: { skipValidations?: boolean }) {
    super(allTokens, {
      recoveryEnabled: true,
      skipValidations: config?.skipValidations ?? true,
      maxLookahead: 2,
    })
    this.performSelfAnalysis()
  }

  // Semicolon-bounded recovery state.
  // _semicolonBoundedRecovery is set to true in the MANY body of `statements`
  // before entering `statement`, and cleared after it returns.
  // _statementStartIdx records the token index when statement's callback begins,
  // so findReSyncTokenType can check whether the error is from the statement's
  // own OR (no tokens consumed) vs. a cascade from inside a matched subrule.
  private _semicolonBoundedRecovery = false
  private _statementStartIdx = -1

  // True while parsing an EXPIRE ROWS WHEN predicate (see expireRowsClause).
  private inExpireRowsPredicate = false

  // `name [. name]* (` ahead: a (schema-qualified) table function call
  private isTableFunctionCallAhead(): boolean {
    let i = 1
    for (;;) {
      const tok = this.LA(i)
      const t = tok.tokenType
      const isName =
        t === Identifier ||
        t === QuotedIdentifier ||
        t === StringLiteral ||
        tokenMatcher(tok, IdentifierKeyword)
      if (!isName) return false
      const next = this.LA(i + 1).tokenType
      if (next === LParen) return true
      if (next !== Dot) return false
      i += 2
    }
  }

  // Implicit PIVOT alias: as for tables, but a word followed by PIVOT /
  // WHERE is the next (implicit) statement, `t PIVOT (...)\nu PIVOT (...)`.
  private pivotAliasAllowed(): boolean {
    if (this.LA(1).tokenType === As) return true
    const la2 = this.LA(2).tokenType
    return la2 !== Pivot && la2 !== Where && this.implicitTableAliasAllowed()
  }

  // Implicit (no AS) table alias allowed at LA(1)? Mirrors the server's
  // tableAliasStop for the words that are identifiers here.
  private implicitTableAliasAllowed(): boolean {
    const la1 = this.LA(1).tokenType
    // Don't consume LATEST as alias when followed by ON or BY (latestOnClause)
    if (la1 === Latest) {
      const la2 = this.LA(2).tokenType
      return la2 !== On && la2 !== By
    }
    // Don't consume OWNED as alias when followed by BY (OWNED BY clause)
    if (la1 === Owned) return this.LA(2).tokenType !== By
    // If next token is AS, always allow (explicit alias)
    if (la1 === As) return true
    if (TABLE_ALIAS_STOP_TOKENS.has(la1)) return false
    // Join clause words (server tableAliasStop): `ASOF JOIN t TOLERANCE 2s`,
    // `WINDOW JOIN t RANGE BETWEEN ...`, `... EXCLUDE PREVAILING`
    if (la1 === Tolerance || la1 === Range) return false
    if (
      (la1 === Exclude || la1 === Include) &&
      this.LA(2).tokenType === Prevailing
    )
      return false
    // Don't consume identifier as alias if followed by LParen —
    // it's a function call starting a new statement, not an alias
    return this.LA(2).tokenType !== LParen
  }

  findReSyncTokenType(): TokenType {
    if (this._semicolonBoundedRecovery) {
      const currIdx = (this as unknown as CstParserInternals).currIdx
      // Only use semicolon-bounded recovery when no tokens have been consumed
      // since statement entered — meaning the statement's OR itself failed
      // (NoViableAltException, no alternative matched).
      // When tokens WERE consumed, the error cascaded from inside a matched
      // subrule (e.g. selectStatement→expression).  In that case, default
      // recovery is correct — it avoids skipping to a distant semicolon.
      if (currIdx === this._statementStartIdx) {
        let k = 1
        while (true) {
          const tok = this.LA(k)
          if (tokenMatcher(tok, EOF)) break
          if (tokenMatcher(tok, Semicolon)) return Semicolon
          k++
        }
      }
    }
    // Fall back to default behavior
    return (
      CstParser.prototype as unknown as CstParserInternals
    ).findReSyncTokenType.call(this)
  }

  // Override to avoid expensive getLookaheadPathsForOr computation.
  // With ~70 alternatives in the identifier rule, the default implementation
  // generates thousands of lookahead path combinations which blocks the UI.
  raiseNoAltException(occurrence: number, errMsgTypes: string) {
    const actual = this.LA(1)
    const previous = this.LA(0)
    const errMsg = errMsgTypes
      ? `Expecting: ${errMsgTypes}\nbut found: '${actual.image}'`
      : `Unexpected token: '${actual.image}'`
    throw (this as unknown as CstParserInternals).SAVE_ERROR(
      new NoViableAltException(errMsg, actual, previous),
    )
  }

  raiseEarlyExitException(
    occurrence: number,
    prodType: number,
    userDefinedErrMsg: string,
  ) {
    const actual = this.LA(1)
    const previous = this.LA(0)
    const errMsg = userDefinedErrMsg
      ? `Expecting: ${userDefinedErrMsg}\nbut found: '${actual.image}'`
      : `Unexpected token: '${actual.image}', expecting at least one iteration`
    throw (this as unknown as CstParserInternals).SAVE_ERROR(
      new EarlyExitException(errMsg, actual, previous),
    )
  }

  // Helper: check if a token type is a time unit
  private isTimeUnit(tokenType: TokenType): boolean {
    return (
      tokenType === Hour ||
      tokenType === Hours ||
      tokenType === Day ||
      tokenType === Days ||
      tokenType === Week ||
      tokenType === Weeks ||
      tokenType === Month ||
      tokenType === Months ||
      tokenType === Year ||
      tokenType === Years ||
      tokenType === Minute ||
      tokenType === Minutes ||
      tokenType === Second ||
      tokenType === Seconds ||
      tokenType === Millisecond ||
      tokenType === Milliseconds ||
      tokenType === Microsecond ||
      tokenType === Microseconds ||
      tokenType === Nanosecond ||
      tokenType === Nanoseconds
    )
  }

  // ROLLUP( / CUBE( at LA(offset): SqlParser.hasGroupingSyntaxLookahead.
  private isRollupOrCubeStart(offset: number): boolean {
    const t = this.LA(offset).tokenType
    return (
      (t === Rollup || t === Cube) && this.LA(offset + 1).tokenType === LParen
    )
  }

  // ROLLUP( / CUBE( / GROUPING SETS at LA(offset).
  private isGroupingSetsStart(offset: number): boolean {
    return (
      this.isRollupOrCubeStart(offset) ||
      (this.LA(offset).tokenType === Grouping &&
        this.LA(offset + 1).tokenType === Sets)
    )
  }

  // QuestDB accepts these case-sensitively. See SqlParser.isValidSampleByPeriodLetter.
  private isSampleByPeriodLetter(image: string): boolean {
    return image.length === 1 && "nUTsmhdwMy".includes(image)
  }

  // ==========================================================================
  // Entry point
  // ==========================================================================

  // Empty statements (`;;`, a leading `;`) are skipped, as in
  // SqlCompilerImpl.compileBatch (getNextValidTokenPosition).
  public statements = this.RULE("statements", () => {
    this.MANY(() => this.CONSUME(Semicolon))
    this.MANY2(() => {
      this._semicolonBoundedRecovery = true
      try {
        this.SUBRULE(this.statement)
      } finally {
        this._semicolonBoundedRecovery = false
      }
      this.MANY3(() => this.CONSUME2(Semicolon))
    })
  })

  public statement = this.RULE("statement", () => {
    // Record token position so findReSyncTokenType can distinguish
    // "statement's OR failed" (no tokens consumed) from "error cascaded
    // from inside a matched subrule" (tokens consumed).
    this._statementStartIdx = (this as unknown as CstParserInternals).currIdx
    this.OR([
      {
        // WITH-prefixed statements (CTE): parse WITH clause once, then
        // dispatch to the correct body via keyword lookahead. This avoids
        // BACKTRACK gates that re-parse the entire CTE prefix for each
        // alternative.
        GATE: () => this.LA(1).tokenType === With,
        ALT: () => this.SUBRULE(this.withStatement),
      },
      {
        GATE: () => this.LA(1).tokenType === Insert,
        ALT: () => this.SUBRULE(this.insertStatement),
      },
      {
        GATE: () => this.LA(1).tokenType === Update,
        ALT: () => this.SUBRULE(this.updateStatement),
      },
      { ALT: () => this.SUBRULE(this.selectStatement) },
      { ALT: () => this.SUBRULE(this.createStatement) },
      { ALT: () => this.SUBRULE(this.dropStatement) },
      { ALT: () => this.SUBRULE(this.truncateTableStatement) },
      { ALT: () => this.SUBRULE(this.renameTableStatement) },
      { ALT: () => this.SUBRULE(this.addUserStatement) },
      { ALT: () => this.SUBRULE(this.removeUserStatement) },
      { ALT: () => this.SUBRULE(this.assumeServiceAccountStatement) },
      { ALT: () => this.SUBRULE(this.exitServiceAccountStatement) },
      { ALT: () => this.SUBRULE(this.cancelQueryStatement) },
      { ALT: () => this.SUBRULE(this.showStatement) },
      { ALT: () => this.SUBRULE(this.explainStatement) },
      { ALT: () => this.SUBRULE(this.alterStatement) },
      { ALT: () => this.SUBRULE(this.copyStatement) },
      { ALT: () => this.SUBRULE(this.checkpointStatement) },
      { ALT: () => this.SUBRULE(this.snapshotStatement) },
      {
        GATE: this.BACKTRACK(this.grantAssumeServiceAccountStatement),
        ALT: () => this.SUBRULE(this.grantAssumeServiceAccountStatement),
      },
      {
        GATE: this.BACKTRACK(this.revokeAssumeServiceAccountStatement),
        ALT: () => this.SUBRULE(this.revokeAssumeServiceAccountStatement),
      },
      { ALT: () => this.SUBRULE(this.grantStatement) },
      { ALT: () => this.SUBRULE(this.revokeStatement) },
      { ALT: () => this.SUBRULE(this.vacuumTableStatement) },
      { ALT: () => this.SUBRULE(this.resumeWalStatement) },
      {
        GATE: () =>
          this.LA(2).tokenType === Type &&
          (this.LA(3).tokenType === Bypass || this.LA(3).tokenType === Wal),
        ALT: () => this.SUBRULE(this.setTypeStatement),
      },
      { ALT: () => this.SUBRULE(this.setStatement) },
      { ALT: () => this.SUBRULE(this.transactionStatement) },
      { ALT: () => this.SUBRULE(this.deallocateStatement) },
      { ALT: () => this.SUBRULE(this.pgNoOpStatement) },
      { ALT: () => this.SUBRULE(this.reindexTableStatement) },
      { ALT: () => this.SUBRULE(this.refreshMaterializedViewStatement) },
      {
        GATE: this.BACKTRACK(this.pivotStatement),
        ALT: () => this.SUBRULE(this.pivotStatement),
      },
      { ALT: () => this.SUBRULE(this.backupStatement) },
      {
        // RESTORE alone stays the table of an implicit SELECT
        GATE: () => this.LA(2).tokenType === Table,
        ALT: () => this.SUBRULE(this.restoreTableStatement),
      },
      { ALT: () => this.SUBRULE(this.switchStatement) },
      {
        GATE: () =>
          this.LA(1).tokenType === Compile && this.LA(2).tokenType === View,
        ALT: () => this.SUBRULE(this.compileViewStatement),
      },
      {
        // SHOW / COPY / GRANT ... at statement start are statement keywords
        // on the server, never the table of an implicit SELECT
        GATE: () => !ALIAS_STOP_STATEMENT_TOKENS.has(this.LA(1).tokenType),
        ALT: () => this.SUBRULE(this.implicitSelectStatement),
      },
    ])
  })

  // ==========================================================================
  // WITH Statement (CTE wrapper)
  // ==========================================================================
  //
  // Parses the WITH clause once, then dispatches to the correct body
  // (INSERT, UPDATE, or SELECT) via simple keyword lookahead.
  // This avoids the old BACKTRACK gates which re-parsed the entire CTE
  // prefix for each alternative, causing O(n*alternatives) work.

  private withStatement = this.RULE("withStatement", () => {
    this.SUBRULE(this.withClause)
    this.OR([
      {
        GATE: () => this.LA(1).tokenType === Insert,
        ALT: () => this.SUBRULE(this.insertStatement),
      },
      {
        GATE: () => this.LA(1).tokenType === Update,
        ALT: () => this.SUBRULE(this.updateStatement),
      },
      {
        // SELECT after WITH: no DECLARE/WITH prefixes allowed here
        ALT: () => this.SUBRULE(this.selectBody),
      },
      // implicit select after WITH: `WITH c AS (...) c WHERE ...`
      { ALT: () => this.SUBRULE(this.implicitSelectStatement) },
    ])
  })

  // ==========================================================================
  // SELECT Statement
  // ==========================================================================

  // After a DECLARE or WITH prefix the query may also be an implicit select
  // (`DECLARE @x := 1 (SELECT @x)`, `DECLARE @lim := 1 t WHERE x > @lim`,
  // `(WITH c AS (...) c)`), as in the server's parseQuery. Without a prefix
  // a plain SELECT is required (the implicit form is its own statement).
  // The body stays a direct child (`selectStatement.children.selectBody`):
  // the web console walks that CST shape (notebook DECLARE injection).
  private selectStatement = this.RULE("selectStatement", () => {
    this.OR([
      {
        ALT: () => {
          this.OR1([
            {
              ALT: () => {
                this.SUBRULE(this.declareClause)
                this.OPTION(() => this.SUBRULE(this.withClause))
              },
            },
            { ALT: () => this.SUBRULE1(this.withClause) },
          ])
          this.OR2([
            {
              GATE: () => this.LA(1).tokenType === Select,
              ALT: () => this.SUBRULE1(this.selectBody),
            },
            { ALT: () => this.SUBRULE(this.implicitSelectStatement) },
          ])
        },
      },
      { ALT: () => this.SUBRULE(this.selectBody) },
    ])
  })

  private selectBody = this.RULE("selectBody", () => {
    this.SUBRULE(this.simpleSelect)
    this.MANY(() => {
      this.SUBRULE(this.setOperation)
    })
  })

  private withClause = this.RULE("withClause", () => {
    this.CONSUME(With)
    this.SUBRULE(this.cteDefinition)
    this.MANY(() => {
      this.CONSUME(Comma)
      this.SUBRULE1(this.cteDefinition)
    })
  })

  private cteDefinition = this.RULE("cteDefinition", () => {
    this.SUBRULE(this.identifier)
    this.CONSUME(As)
    this.CONSUME(LParen)
    this.OR([
      {
        GATE: () => {
          const la1 = this.LA(1).tokenType
          return la1 === Select || la1 === With || la1 === Declare
        },
        ALT: () => this.SUBRULE(this.selectStatement),
      },
      { ALT: () => this.SUBRULE(this.implicitSelectStatement) },
    ])
    this.CONSUME(RParen)
  })

  private simpleSelect = this.RULE("simpleSelect", () => {
    this.CONSUME(Select)
    this.OPTION(() => this.CONSUME(Distinct))
    this.SUBRULE(this.selectList)
    this.OPTION1(() => {
      this.CONSUME(From)
      this.SUBRULE(this.fromClause)
      // WHERE / LATEST / PIVOT / SAMPLE BY / GROUP BY
      this.selectClauseChain()
      // Named window clause: WINDOW w AS (...) [, w2 AS (...)]
      // Standard SQL places WINDOW between HAVING/GROUP BY and ORDER BY.
      // GATE: disambiguate from WINDOW JOIN (which lives inside fromClause,
      // and appears as the first token of a join, not here after GROUP BY).
      this.option(10, {
        GATE: () =>
          this.LA(1).tokenType === Window && this.LA(2).tokenType !== Join,
        DEF: () => this.SUBRULE(this.windowClause),
      })
      // SUBSAMPLE method(args): after WHERE / LATEST ON / SAMPLE BY / GROUP BY /
      // WINDOW and before ORDER BY / LIMIT (questdb/questdb#7013).
      this.OPTION8(() => this.SUBRULE(this.subsampleClause))
      this.OPTION6(() => this.SUBRULE(this.orderByClause))
      this.OPTION7(() => this.SUBRULE(this.limitClause))
    })
  })

  // WHERE / LATEST ON|BY / PIVOT / SAMPLE BY / GROUP BY of simpleSelect and
  // implicitSelectBody (inlined into the calling rule, so the CST children
  // stay on that rule). Server order (SqlParser.parseFromClause):
  //   [LATEST BY (deprecated)] WHERE, LATEST ON, PIVOT, SAMPLE BY, GROUP BY
  // The orders accepted before are kept: SAMPLE BY -> LATEST and
  // GROUP BY -> PIVOT. Written as alternatives (not a run of OPTIONs) so that
  // autocomplete never offers a clause that was already used.
  // Indexes start at 20 to stay clear of the calling rules' own indexes.
  private selectClauseChain(): void {
    // Every call site needs its own fixed occurrence index (the same at
    // recording time and at parse time), hence the explicit numbers.
    const latest = (i: number) => this.subrule(i, this.latestOnClause)
    const where = (i: number) => this.subrule(i, this.whereClause)
    const sample = (i: number) => this.subrule(i, this.sampleByClause)
    const group = (i: number) => this.subrule(i, this.groupByClause)
    // PIVOT (...) [[AS] alias] (parsePivot -> setModelAliasAndGetOptTok)
    const pivot = (i: number) => {
      this.consume(i, Pivot)
      this.consume(i, LParen)
      this.subrule(i, this.pivotBody)
      this.consume(i, RParen)
      this.option(i + 5, {
        GATE: () => this.pivotAliasAllowed(),
        DEF: () => {
          this.option(i + 6, () => this.consume(i, As))
          this.subrule(i, this.identifier, { LABEL: "pivotAlias" })
        },
      })
    }
    // Each helper call gets its own base `b` (spaced by 10) and uses each
    // subrule at most once with index b, and option indexes b..b+2.
    // PIVOT [SAMPLE BY] [GROUP BY]
    const fromPivot = (b: number) => {
      pivot(b)
      this.option(b, () => sample(b))
      this.option(b + 1, () => group(b))
    }
    // SAMPLE BY [LATEST] [GROUP BY] [PIVOT]
    const fromSample = (b: number) => {
      sample(b)
      this.option(b, () => latest(b))
      this.option(b + 1, () => group(b))
      this.option(b + 2, () => pivot(b))
    }
    // GROUP BY [PIVOT]
    const fromGroup = (b: number) => {
      group(b)
      this.option(b, () => pivot(b))
    }
    // after LATEST: PIVOT [SAMPLE BY] [GROUP BY] | SAMPLE BY [GROUP BY]
    //               | GROUP BY [PIVOT]
    const afterLatest = (b: number): void => {
      this.option(b, () => {
        this.or(b, [
          { ALT: () => fromPivot(b + 10) },
          {
            ALT: () => {
              sample(b + 20)
              this.option(b + 20, () => group(b + 20))
            },
          },
          { ALT: () => fromGroup(b + 30) },
        ])
      })
    }
    const withoutLatest = (b: number): void => {
      this.or(b, [
        { ALT: () => fromPivot(b + 10) },
        { ALT: () => fromSample(b + 20) },
        { ALT: () => fromGroup(b + 30) },
      ])
    }
    this.option(20, () => {
      this.or(20, [
        {
          // LATEST BY|ON [WHERE] ... (LATEST BY right after the table)
          ALT: () => {
            latest(20)
            this.option(21, () => where(20))
            afterLatest(30)
          },
        },
        {
          ALT: () => {
            where(21)
            this.option(22, () => {
              this.or(21, [
                {
                  ALT: () => {
                    latest(21)
                    afterLatest(70)
                  },
                },
                { ALT: () => withoutLatest(110) },
              ])
            })
          },
        },
        { ALT: () => withoutLatest(150) },
      ])
    })
  }

  private setOperation = this.RULE("setOperation", () => {
    this.OR([
      {
        ALT: () => {
          this.CONSUME(Union)
          // UNION DISTINCT is plain UNION on the server (parseDml)
          this.OPTION1(() => {
            this.OR2([
              { ALT: () => this.CONSUME(All) },
              { ALT: () => this.CONSUME(Distinct) },
            ])
          })
        },
      },
      {
        ALT: () => {
          this.OR3([
            { ALT: () => this.CONSUME(Except) },
            { ALT: () => this.CONSUME(Intersect) },
          ])
          this.OPTION(() => this.CONSUME1(All))
        },
      },
    ])
    // Right operand: full SELECT or bare table/implicit form; a branch may
    // start with its own WITH or DECLARE (WithClauseTest, DeclareTest)
    this.OR1([
      { ALT: () => this.SUBRULE(this.simpleSelect) },
      {
        GATE: () => {
          const t = this.LA(1).tokenType
          return t === With || t === Declare
        },
        ALT: () => this.SUBRULE(this.selectStatement),
      },
      { ALT: () => this.SUBRULE(this.implicitSelectBody) },
    ])
  })

  private selectList = this.RULE("selectList", () => {
    this.OR([
      {
        GATE: () => this.LA(1).tokenType === Star,
        ALT: () => {
          this.CONSUME(Star)
          // Allow additional items after *: SELECT *, rank() OVER ...
          this.MANY(() => {
            this.CONSUME(Comma)
            this.SUBRULE1(this.selectItem)
          })
          // QuestDB accepts a trailing comma in the select list — matches
          // the Java parser's behaviour. Default 2-token lookahead keeps
          // MANY from entering on a trailing "," followed by a keyword.
          this.OPTION(() => this.CONSUME2(Comma))
        },
      },
      {
        ALT: () => {
          this.SUBRULE(this.selectItem)
          this.MANY1(() => {
            this.CONSUME1(Comma)
            this.SUBRULE2(this.selectItem)
          })
          this.OPTION1(() => this.CONSUME3(Comma))
        },
      },
    ])
  })

  private selectItem = this.RULE("selectItem", () => {
    this.OR([
      {
        GATE: this.BACKTRACK(this.qualifiedStar),
        ALT: () => this.SUBRULE(this.qualifiedStar),
      },
      // Bare * can appear anywhere in the select list (e.g., SELECT amount, *)
      { ALT: () => this.CONSUME(Star) },
      { ALT: () => this.SUBRULE(this.expression) },
    ])
    this.OPTION({
      GATE: () => {
        // If next token is AS, always allow (explicit alias)
        if (this.LA(1).tokenType === As) return true
        if (COLUMN_ALIAS_STOP_TOKENS.has(this.LA(1).tokenType)) return false
        // Don't consume identifier as alias if followed by LParen —
        // it's a function call starting a new statement, not an alias
        return this.LA(2).tokenType !== LParen
      },
      DEF: () => {
        this.OPTION1(() => this.CONSUME(As))
        this.SUBRULE(this.identifier)
      },
    })
  })

  private qualifiedStar = this.RULE("qualifiedStar", () => {
    this.SUBRULE(this.identifier)
    this.MANY(() => {
      this.CONSUME(Dot)
      this.SUBRULE1(this.identifier)
    })
    this.CONSUME1(Dot)
    this.CONSUME(Star)
  })

  // ==========================================================================
  // FROM Clause
  // ==========================================================================

  private fromClause = this.RULE("fromClause", () => {
    this.SUBRULE(this.fromSource)
    this.MANY({
      // WINDOW/PREVAILING can be either the start of a WINDOW/PREVAILING JOIN
      // or the start of the top-level WINDOW clause that follows fromClause
      // (SELECT ... FROM t WINDOW w AS (...)). Only iterate when the next
      // two tokens form a JOIN so the top-level WINDOW clause keeps its tokens.
      GATE: () => {
        const la1 = this.LA(1).tokenType
        if (la1 === Window || la1 === Prevailing) {
          return this.LA(2).tokenType === Join
        }
        return true
      },
      DEF: () => {
        this.OR([
          { ALT: () => this.SUBRULE(this.joinClause) },
          {
            ALT: () => {
              this.CONSUME(Comma)
              this.OPTION(() => this.CONSUME(Lateral))
              this.SUBRULE1(this.fromSource)
            },
          },
        ])
      },
    })
  })

  private fromSource = this.RULE("fromSource", () => {
    this.OR([
      {
        GATE: () => this.LA(1).tokenType === Unnest,
        ALT: () => this.SUBRULE(this.unnestClause),
      },
      { ALT: () => this.SUBRULE(this.tableRef) },
    ])
  })

  // Single UNNEST argument: expression [COLUMNS(name TYPE, ...)]
  private unnestArg = this.RULE("unnestArg", () => {
    this.SUBRULE(this.expression)
    // Optional JSON COLUMNS specification
    this.OPTION(() => {
      this.CONSUME(Columns)
      this.CONSUME(LParen)
      this.SUBRULE(this.unnestColumnDef)
      this.MANY(() => {
        this.CONSUME(Comma)
        this.SUBRULE1(this.unnestColumnDef)
      })
      this.CONSUME(RParen)
    })
  })

  // Single UNNEST COLUMNS definition: name TYPE
  private unnestColumnDef = this.RULE("unnestColumnDef", () => {
    this.SUBRULE(this.identifier)
    this.SUBRULE(this.dataType)
  })

  // UNNEST clause: UNNEST(unnestArg, ...) [WITH ORDINALITY] [AS alias | alias] [(col1, col2, ...)]
  // unnestArg: expression [COLUMNS(name TYPE, ...)]
  private unnestClause = this.RULE("unnestClause", () => {
    this.CONSUME(Unnest)
    this.CONSUME(LParen)
    this.SUBRULE(this.unnestArg)
    this.MANY(() => {
      this.CONSUME(Comma)
      this.SUBRULE1(this.unnestArg)
    })
    this.CONSUME(RParen)
    // Optional WITH ORDINALITY
    this.OPTION(() => {
      this.CONSUME(With)
      this.CONSUME(Ordinality)
    })
    // Optional alias + column aliases; the column alias list may also come
    // without a table alias: UNNEST(...) (v) (server parseUnnest0)
    this.OPTION1({
      // Implicit alias: not a join / clause / statement word (server
      // tableAliasStop), so `UNNEST(..) LEFT JOIN y` and
      // `UNNEST(..) WINDOW w AS (..)` keep their meaning.
      GATE: () =>
        this.LA(1).tokenType === As ||
        !TABLE_ALIAS_STOP_TOKENS.has(this.LA(1).tokenType),
      DEF: () =>
        this.OR([
          {
            ALT: () => {
              this.CONSUME(As)
              this.SUBRULE(this.identifier, { LABEL: "unnestAlias" })
            },
          },
          {
            ALT: () => this.SUBRULE1(this.identifier, { LABEL: "unnestAlias" }),
          },
        ]),
    })
    // Optional column alias list: (col1, col2, ...)
    this.OPTION2(() => {
      this.CONSUME1(LParen)
      this.SUBRULE2(this.identifier)
      this.MANY1(() => {
        this.CONSUME1(Comma)
        this.SUBRULE3(this.identifier)
      })
      this.CONSUME1(RParen)
    })
  })

  // Implicit SELECT body: allows bare table references with optional clauses
  // inside parentheses, e.g. (tableName), (tableName WHERE ...), (tableName LATEST ON ...)
  // QuestDB treats these as implicit SELECT * FROM ...
  private implicitSelectBody = this.RULE("implicitSelectBody", () => {
    this.SUBRULE(this.fromClause)
    // WHERE / LATEST / PIVOT / SAMPLE BY / GROUP BY, as in simpleSelect
    this.selectClauseChain()
    this.OPTION6(() => this.SUBRULE(this.subsampleClause))
    this.OPTION4(() => this.SUBRULE(this.orderByClause))
    this.OPTION5(() => this.SUBRULE(this.limitClause))
  })

  // Implicit SELECT statement: bare table reference with optional clauses and set operations.
  // Used at the top-level statement dispatch for queries like: sensor_1 UNION sensor_2
  private implicitSelectStatement = this.RULE("implicitSelectStatement", () => {
    this.SUBRULE(this.implicitSelectBody)
    this.MANY(() => {
      this.SUBRULE(this.setOperation)
    })
  })

  private tableRef = this.RULE("tableRef", () => {
    const isTableFunctionCall = this.BACKTRACK(this.tableFunctionCall)
    this.OR([
      {
        // Standard subquery: (SELECT ...), (WITH ...), (DECLARE ...)
        GATE: () => {
          const la2 = this.LA(2).tokenType
          return la2 === Select || la2 === With || la2 === Declare
        },
        ALT: () => {
          this.CONSUME(LParen)
          this.SUBRULE(this.selectStatement)
          this.CONSUME(RParen)
        },
      },
      {
        // Parenthesized SHOW statement as table source: (SHOW PARAMETERS), (SHOW TABLES), etc.
        GATE: () => this.LA(2).tokenType === Show,
        ALT: () => {
          this.CONSUME3(LParen)
          this.SUBRULE(this.showStatement)
          this.CONSUME3(RParen)
        },
      },
      {
        // Implicit SELECT with optional set operations: (tableName ...), (t1 UNION t2), etc.
        ALT: () => {
          this.CONSUME2(LParen)
          this.SUBRULE(this.implicitSelectStatement)
          this.CONSUME2(RParen)
        },
      },
      {
        // @variable reference as table source (DECLARE @subquery := (...); SELECT * FROM @subquery)
        ALT: () => this.CONSUME(VariableReference),
      },
      { ALT: () => this.CONSUME(StringLiteral) },
      // tableName before tableFunctionCall: content assist ignores GATEs and
      // prunes later alternatives once one path consumes the input, so the
      // table path must come first or `FROM s.t ` would only offer `(`.
      {
        GATE: () =>
          !this.isTableFunctionCallAhead() || !isTableFunctionCall.call(this),
        ALT: () => this.SUBRULE(this.tableName),
      },
      {
        GATE: isTableFunctionCall,
        ALT: () => this.SUBRULE(this.tableFunctionCall),
      },
    ])
    // Optional TIMESTAMP designation on subquery/table results
    this.OPTION2(() => {
      this.CONSUME(Timestamp)
      this.CONSUME1(LParen)
      this.SUBRULE1(this.columnRef)
      this.CONSUME1(RParen)
    })
    // Optional alias — but NOT if the next token starts a clause
    // (e.g., LATEST ON/BY should not be consumed as alias)
    this.OPTION({
      GATE: () => this.implicitTableAliasAllowed(),
      DEF: () => {
        this.OR1([
          {
            ALT: () => {
              this.CONSUME(As)
              this.SUBRULE(this.identifier)
            },
          },
          {
            ALT: () => this.SUBRULE1(this.identifier),
          },
        ])
      },
    })
    // TIMESTAMP designation after the alias: FROM t alias TIMESTAMP(col)
    this.OPTION5(() => this.SUBRULE(this.aliasTimestampDesignation))
  })

  private aliasTimestampDesignation = this.RULE(
    "aliasTimestampDesignation",
    () => {
      this.CONSUME(Timestamp)
      this.CONSUME(LParen)
      this.SUBRULE(this.columnRef)
      this.CONSUME(RParen)
    },
  )

  private tableFunctionCall = this.RULE("tableFunctionCall", () => {
    this.SUBRULE(this.tableFunctionName)
    this.CONSUME(LParen)
    this.OPTION(() => {
      this.SUBRULE(this.expression)
      this.MANY(() => {
        this.CONSUME(Comma)
        this.SUBRULE1(this.expression)
      })
    })
    this.CONSUME(RParen)
  })

  // Optionally schema-qualified: pg_catalog.pg_class(), information_schema.tables()
  private tableFunctionName = this.RULE("tableFunctionName", () => {
    this.SUBRULE(this.identifier)
    this.MANY(() => {
      this.CONSUME(Dot)
      this.SUBRULE1(this.identifier)
    })
  })

  // ---- Join clause: dispatches to type-specific sub-rules so that each
  //      join type only offers its own valid postamble tokens.
  private joinClause = this.RULE("joinClause", () => {
    this.OR([
      { ALT: () => this.SUBRULE(this.asofLtJoin) },
      { ALT: () => this.SUBRULE(this.spliceJoin) },
      { ALT: () => this.SUBRULE(this.windowJoin) },
      { ALT: () => this.SUBRULE(this.horizonJoin) },
      { ALT: () => this.SUBRULE(this.standardJoin) },
    ])
  })

  // ASOF/LT JOIN: ON + TOLERANCE
  private asofLtJoin = this.RULE("asofLtJoin", () => {
    this.OR([
      { ALT: () => this.CONSUME(Asof) },
      { ALT: () => this.CONSUME(Lt) },
    ])
    this.CONSUME(Join)
    this.SUBRULE(this.tableRef)
    this.OPTION(() => {
      this.CONSUME(On)
      this.SUBRULE(this.expression)
    })
    this.OPTION1(() => {
      this.CONSUME(Tolerance)
      this.CONSUME(DurationLiteral)
    })
  })

  // SPLICE JOIN: ON only
  private spliceJoin = this.RULE("spliceJoin", () => {
    this.CONSUME(Splice)
    this.CONSUME(Join)
    this.SUBRULE(this.tableRef)
    this.OPTION(() => {
      this.CONSUME(On)
      this.SUBRULE(this.expression)
    })
  })

  // WINDOW/PREVAILING JOIN: ON + RANGE BETWEEN + INCLUDE/EXCLUDE PREVAILING
  private windowJoin = this.RULE("windowJoin", () => {
    this.OR([
      { ALT: () => this.CONSUME(Window) },
      { ALT: () => this.CONSUME(Prevailing) },
    ])
    this.CONSUME(Join)
    this.SUBRULE(this.tableRef)
    this.OPTION(() => {
      this.CONSUME(On)
      this.SUBRULE(this.expression)
    })
    this.OPTION1(() => {
      this.CONSUME(Range)
      this.CONSUME(Between)
      this.SUBRULE(this.windowJoinBound)
      this.CONSUME(And)
      this.SUBRULE1(this.windowJoinBound)
    })
    this.OPTION2(() => {
      this.OR1([
        { ALT: () => this.CONSUME(Include) },
        { ALT: () => this.CONSUME(Exclude) },
      ])
      this.CONSUME1(Prevailing)
    })
  })

  // HORIZON JOIN: tableRef [ON expr] (RANGE FROM/TO/STEP | LIST (...)) AS alias
  // The target is a table or a parenthesised sub-query with an optional alias
  // (server parseJoin: expectTableNameOrSubQuery + setModelAliasAndGetOptTok).
  // tableRef's alias gate refuses RANGE; `LIST (` is refused by its LParen
  // check.
  private horizonJoin = this.RULE("horizonJoin", () => {
    this.CONSUME(Horizon)
    this.CONSUME(Join)
    this.SUBRULE(this.tableRef)
    this.OPTION(() => {
      this.CONSUME(On)
      this.SUBRULE(this.expression)
    })
    // RANGE/LIST is optional: only the LAST join in a chain of HORIZON JOINs
    // carries the trailing RANGE/LIST clause (#6881).
    this.OPTION1(() => {
      this.OR2([
        {
          // RANGE FROM <offset> TO <offset> STEP <offset> AS <alias>
          ALT: () => {
            this.CONSUME(Range)
            this.CONSUME(From)
            this.SUBRULE(this.horizonOffset)
            this.CONSUME(To)
            this.SUBRULE1(this.horizonOffset)
            this.CONSUME(Step)
            this.SUBRULE2(this.horizonOffset)
            this.CONSUME1(As)
            this.SUBRULE1(this.identifier)
          },
        },
        {
          // LIST (<offset>, ...) AS <alias>
          ALT: () => {
            this.CONSUME(List)
            this.CONSUME(LParen)
            this.SUBRULE3(this.horizonOffset)
            this.MANY(() => {
              this.CONSUME(Comma)
              this.SUBRULE4(this.horizonOffset)
            })
            this.CONSUME(RParen)
            this.CONSUME2(As)
            this.SUBRULE2(this.identifier)
          },
        },
      ])
    })
  })

  // Horizon offset value: optional sign + DurationLiteral | NumberLiteral
  // (server expectIntervalLiteral accepts `-` and `+`)
  private horizonOffset = this.RULE("horizonOffset", () => {
    this.OPTION(() => {
      this.OR1([
        { ALT: () => this.CONSUME(Minus) },
        { ALT: () => this.CONSUME(Plus) },
      ])
    })
    this.OR([
      { ALT: () => this.CONSUME(DurationLiteral) },
      { ALT: () => this.CONSUME(NumberLiteral) },
    ])
  })

  // Standard joins: (INNER | LEFT|RIGHT|FULL [OUTER] | CROSS)? JOIN [LATERAL] + ON
  private standardJoin = this.RULE("standardJoin", () => {
    this.OPTION(() => {
      this.OR([
        {
          ALT: () => {
            this.CONSUME(Left)
            this.OPTION1(() => this.CONSUME(Outer))
          },
        },
        {
          ALT: () => {
            this.CONSUME(Right)
            this.OPTION4(() => this.CONSUME1(Outer))
          },
        },
        {
          ALT: () => {
            this.CONSUME(Full)
            this.OPTION5(() => this.CONSUME2(Outer))
          },
        },
        { ALT: () => this.CONSUME(Inner) },
        { ALT: () => this.CONSUME(Cross) },
      ])
    })
    this.CONSUME(Join)
    this.OPTION3(() => this.CONSUME(Lateral))
    this.SUBRULE(this.fromSource)
    this.OPTION2(() => {
      this.CONSUME(On)
      this.SUBRULE(this.expression)
    })
  })

  // Window join bound: <number> <timeUnit> PRECEDING/FOLLOWING | CURRENT ROW [PRECEDING/FOLLOWING] | DurationLiteral PRECEDING/FOLLOWING
  private windowJoinBound = this.RULE("windowJoinBound", () => {
    this.OR([
      {
        GATE: () => this.LA(1).tokenType === Current,
        ALT: () => {
          this.CONSUME(Current)
          this.CONSUME(Row)
          this.OPTION(() => {
            this.OR1([
              { ALT: () => this.CONSUME(Preceding) },
              { ALT: () => this.CONSUME(Following) },
            ])
          })
        },
      },
      {
        // Static bound: DurationLiteral | (Number|String) timeUnit, PRECEDING|FOLLOWING
        GATE: () => {
          const la1 = this.LA(1).tokenType
          if (la1 === DurationLiteral) return true
          return (
            (la1 === NumberLiteral || la1 === StringLiteral) &&
            this.isTimeUnit(this.LA(2).tokenType)
          )
        },
        ALT: () => {
          this.SUBRULE(this.durationExpression)
          this.OR2([
            { ALT: () => this.CONSUME1(Preceding) },
            { ALT: () => this.CONSUME1(Following) },
          ])
        },
      },
      {
        // Dynamic bound (#6859): <expression> [timeUnit] PRECEDING|FOLLOWING,
        // where the bound is a column/cast/function expression.
        ALT: () => {
          this.SUBRULE(this.expression)
          this.OPTION1(() => this.SUBRULE(this.timeUnit))
          this.OR3([
            { ALT: () => this.CONSUME2(Preceding) },
            { ALT: () => this.CONSUME2(Following) },
          ])
        },
      },
    ])
  })

  // Duration expression: DurationLiteral | NumberLiteral timeUnit
  private durationExpression = this.RULE("durationExpression", () => {
    this.OR([
      { ALT: () => this.CONSUME(DurationLiteral) },
      {
        ALT: () => {
          this.OR1([
            { ALT: () => this.CONSUME(NumberLiteral) },
            { ALT: () => this.CONSUME(StringLiteral) },
          ])
          this.SUBRULE(this.timeUnit)
        },
      },
    ])
  })

  // ==========================================================================
  // WHERE Clause
  // ==========================================================================

  private whereClause = this.RULE("whereClause", () => {
    this.CONSUME(Where)
    this.SUBRULE(this.expression)
  })

  // ==========================================================================
  // QuestDB-specific: SAMPLE BY
  // ==========================================================================

  private sampleByClause = this.RULE("sampleByClause", () => {
    this.CONSUME(Sample)
    this.CONSUME(By)
    this.OR([
      // Bare single-letter period unit with no leading digit, e.g. `SAMPLE BY w`
      // (equivalent to `SAMPLE BY 1w`). Lexes as an Identifier; the GATE keeps
      // this alternative restricted to valid unit letters.
      {
        GATE: () =>
          this.LA(1).tokenType === Identifier &&
          this.isSampleByPeriodLetter(this.LA(1).image),
        ALT: () => this.CONSUME(Identifier),
      },
      {
        // SAMPLE BY <expr> [unit letter] (SqlParser.expectSample): a full
        // period (`1h`, `@unit`) or an expression followed by a one-letter
        // unit: `@q h`, `2 h`, `(10+20)m`, `$1 d`. The unit is optional here
        // (the server requires it unless the expression is a full period).
        ALT: () => {
          this.SUBRULE(this.expression, { LABEL: "sampleByExpression" })
          this.OPTION4({
            GATE: () =>
              this.LA(1).tokenType === Identifier &&
              this.isSampleByPeriodLetter(this.LA(1).image),
            DEF: () => this.CONSUME1(Identifier, { LABEL: "sampleByUnit" }),
          })
        },
      },
    ])
    // SAMPLE BY 1h ROLLUP(a) | CUBE(a) | GROUPING SETS ((a), ()): right after
    // the interval, without a plain-key prefix (questdb#6853).
    this.OPTION3(() => this.SUBRULE(this.groupingSetsSpec))
    // Java order: FROM/TO → FILL → ALIGN TO
    this.OPTION(() => this.SUBRULE(this.fromToClause))
    this.OPTION1(() => this.SUBRULE(this.fillClause))
    this.OPTION2(() => this.SUBRULE(this.alignToClause))
  })

  // ==========================================================================
  // QuestDB-specific: LATEST ON / LATEST BY
  // ==========================================================================

  private latestOnClause = this.RULE("latestOnClause", () => {
    this.CONSUME(Latest)
    this.OR([
      {
        // LATEST ON ts PARTITION BY col [, col...]
        GATE: () => this.LA(1).tokenType === On,
        ALT: () => {
          this.CONSUME(On)
          this.SUBRULE(this.latestOnColumn)
          this.CONSUME(Partition)
          this.CONSUME(By)
          this.SUBRULE1(this.latestOnColumn)
          this.MANY(() => {
            this.CONSUME(Comma)
            this.SUBRULE2(this.latestOnColumn)
          })
        },
      },
      {
        // LATEST BY col [, col...]
        ALT: () => {
          this.CONSUME1(By)
          this.SUBRULE3(this.latestOnColumn)
          this.MANY1(() => {
            this.CONSUME1(Comma)
            this.SUBRULE4(this.latestOnColumn)
          })
        },
      },
    ])
  })

  // LATEST ON/BY operand: column or @variable (expectLiteral with decls)
  private latestOnColumn = this.RULE("latestOnColumn", () => {
    this.OR([
      { ALT: () => this.CONSUME(VariableReference) },
      { ALT: () => this.SUBRULE(this.columnRef) },
    ])
  })

  // SUBSAMPLE method(arg, ...): server-side downsampling that returns original
  // rows (uniform, cadence, m4, minmax, lttb, sdt). The method name goes
  // through `identifier`, as QuestDB's parser reads any word here and the
  // optimiser rejects unknown methods, so the six names stay usable as plain
  // identifiers and window functions elsewhere.
  private subsampleClause = this.RULE("subsampleClause", () => {
    this.CONSUME(Subsample)
    this.SUBRULE(this.identifier)
    this.CONSUME(LParen)
    this.SUBRULE(this.expression)
    this.MANY(() => {
      this.CONSUME(Comma)
      this.SUBRULE1(this.expression)
    })
    this.CONSUME(RParen)
  })

  private fillClause = this.RULE("fillClause", () => {
    this.CONSUME(Fill)
    this.CONSUME(LParen)
    this.SUBRULE(this.fillValue)
    this.MANY(() => {
      this.CONSUME(Comma)
      this.SUBRULE1(this.fillValue)
    })
    this.CONSUME(RParen)
  })

  // FILL values are expressions on the server (NULL, PREV, LINEAR, NONE,
  // PREV(col), -1, @var, 1+2, '5', ...).
  private fillValue = this.RULE("fillValue", () => {
    this.SUBRULE(this.expression)
  })

  private alignToClause = this.RULE("alignToClause", () => {
    this.CONSUME(Align)
    this.CONSUME(To)
    this.OR([
      {
        ALT: () => {
          this.CONSUME(First)
          this.CONSUME(Observation)
        },
      },
      {
        ALT: () => {
          this.CONSUME(Calendar)
          // Optional TIME ZONE <expr> (string, @var, $1, function call, ...)
          this.OPTION(() => {
            this.CONSUME(Time)
            this.CONSUME(Zone)
            this.SUBRULE(this.expression, { LABEL: "timeZoneExpression" })
          })
          // Optional WITH OFFSET <expr> (with or without TIME ZONE)
          this.OPTION1(() => {
            this.CONSUME(With)
            this.CONSUME(Offset)
            this.SUBRULE1(this.expression, { LABEL: "offsetExpression" })
          })
        },
      },
    ])
  })

  private fromToClause = this.RULE("fromToClause", () => {
    this.OR([
      {
        ALT: () => {
          this.CONSUME(From)
          this.SUBRULE(this.expression)
          this.OPTION(() => {
            this.CONSUME(To)
            this.SUBRULE1(this.expression)
          })
        },
      },
      {
        ALT: () => {
          this.CONSUME1(To)
          this.SUBRULE2(this.expression)
        },
      },
    ])
  })

  // ==========================================================================
  // GROUP BY, HAVING, ORDER BY, LIMIT
  // ==========================================================================

  // GROUP BY keys (SqlParser.parseGroupByColumns, questdb#6853):
  //   GROUP BY ROLLUP(a, ...) | CUBE(a, ...) | GROUPING SETS ((a, b), (a), ())
  //   GROUP BY expr, ... [, ROLLUP(...) | CUBE(...)]
  // ROLLUP/CUBE must be the last item and GROUPING SETS the only one. The
  // words are not reserved: they are grouping syntax only when `(` (ROLLUP,
  // CUBE) or SETS (GROUPING) follows, otherwise plain keys (`GROUP BY rollup`,
  // `GROUP BY grouping(x)`), hence the LA(2) gates.
  private groupByClause = this.RULE("groupByClause", () => {
    this.CONSUME(Group)
    this.CONSUME(By)
    this.OR([
      {
        GATE: () => this.isGroupingSetsStart(1),
        ALT: () => this.SUBRULE(this.groupingSetsSpec),
      },
      {
        ALT: () => {
          this.SUBRULE(this.expression)
          // Stop before `, ROLLUP(` / `, CUBE(` (taken below) and before
          // `, GROUPING SETS`, which the server rejects after plain keys.
          this.MANY({
            GATE: () => !this.isGroupingSetsStart(2),
            DEF: () => {
              this.CONSUME(Comma)
              this.SUBRULE1(this.expression)
            },
          })
          this.OPTION(() => {
            this.CONSUME1(Comma)
            this.SUBRULE(this.rollupOrCubeSpec)
          })
        },
      },
    ])
  })

  // ROLLUP(...) | CUBE(...) | GROUPING SETS (...)
  private groupingSetsSpec = this.RULE("groupingSetsSpec", () => {
    this.OR([
      { ALT: () => this.SUBRULE(this.rollupOrCubeSpec) },
      { ALT: () => this.SUBRULE(this.explicitGroupingSets) },
    ])
  })

  // ROLLUP(col, ...) | CUBE(col, ...): at least one key, column references
  // only (SqlParser.parseParenthesizedColumnList + ensureColumnReferences).
  private rollupOrCubeSpec = this.RULE("rollupOrCubeSpec", () => {
    this.OR([
      { ALT: () => this.CONSUME(Rollup) },
      { ALT: () => this.CONSUME(Cube) },
    ])
    this.CONSUME(LParen)
    this.SUBRULE(this.groupingKey)
    this.MANY(() => {
      this.CONSUME(Comma)
      this.SUBRULE1(this.groupingKey)
    })
    this.CONSUME(RParen)
  })

  // A grouping key: a column or a DECLARE variable, optionally parenthesized.
  // The server parses an expression and then checks it resolves to a column
  // (SqlParser.parseParenthesizedColumnList / parseExplicitGroupingSets).
  private groupingKey = this.RULE("groupingKey", () => {
    this.OR([
      {
        ALT: () => {
          this.CONSUME(LParen)
          this.SUBRULE(this.groupingKey)
          this.CONSUME(RParen)
        },
      },
      { ALT: () => this.CONSUME(VariableReference) },
      { ALT: () => this.SUBRULE(this.columnRef) },
    ])
  })

  // GROUPING SETS ((a, b), (a), ()): every set is parenthesised, `()` is the
  // empty set (SqlParser.parseExplicitGroupingSets).
  private explicitGroupingSets = this.RULE("explicitGroupingSets", () => {
    this.CONSUME(Grouping)
    this.CONSUME(Sets)
    this.CONSUME(LParen)
    this.SUBRULE(this.groupingSet)
    this.MANY(() => {
      this.CONSUME(Comma)
      this.SUBRULE1(this.groupingSet)
    })
    this.CONSUME(RParen)
  })

  private groupingSet = this.RULE("groupingSet", () => {
    this.CONSUME(LParen)
    this.OPTION(() => {
      this.SUBRULE(this.groupingKey)
      this.MANY(() => {
        this.CONSUME(Comma)
        this.SUBRULE1(this.groupingKey)
      })
    })
    this.CONSUME(RParen)
  })

  private orderByClause = this.RULE("orderByClause", () => {
    this.CONSUME(Order)
    this.CONSUME(By)
    this.SUBRULE(this.orderByItem)
    this.MANY(() => {
      this.CONSUME(Comma)
      this.SUBRULE1(this.orderByItem)
    })
  })

  private orderByItem = this.RULE("orderByItem", () => {
    this.SUBRULE(this.expression)
    this.OPTION(() => {
      this.OR([
        { ALT: () => this.CONSUME(Asc) },
        { ALT: () => this.CONSUME(Desc) },
      ])
    })
  })

  private limitClause = this.RULE("limitClause", () => {
    this.CONSUME(Limit)
    // Open-ended limits `LIMIT 5,` and `LIMIT ,5` are accepted by the server
    this.OR([
      {
        ALT: () => {
          this.CONSUME1(Comma, { LABEL: "openLowerBound" })
          this.SUBRULE2(this.expression)
        },
      },
      {
        ALT: () => {
          this.SUBRULE(this.expression)
          this.OPTION(() => {
            this.CONSUME(Comma)
            this.OPTION1(() => this.SUBRULE1(this.expression))
          })
        },
      },
    ])
  })

  // ==========================================================================
  // INSERT Statement
  // ==========================================================================

  private insertStatement = this.RULE("insertStatement", () => {
    this.CONSUME(Insert)
    this.OPTION1(() => {
      this.OR([
        { ALT: () => this.CONSUME(Atomic) },
        {
          ALT: () => this.SUBRULE(this.batchClause),
        },
      ])
    })
    this.CONSUME(Into)
    this.SUBRULE(this.tableNameOrString)
    // Batch clause can also appear after table name
    this.OPTION2(() => this.SUBRULE1(this.batchClause))
    this.OPTION3(() => {
      this.CONSUME(LParen)
      this.SUBRULE(this.identifier)
      this.MANY(() => {
        this.CONSUME(Comma)
        this.SUBRULE1(this.identifier)
      })
      this.CONSUME(RParen)
    })
    this.OR1([
      { ALT: () => this.SUBRULE(this.valuesClause) },
      { ALT: () => this.SUBRULE(this.selectStatement) },
    ])
  })

  private valuesClause = this.RULE("valuesClause", () => {
    this.CONSUME(Values)
    this.SUBRULE(this.valuesList)
    this.MANY(() => {
      this.CONSUME(Comma)
      this.SUBRULE1(this.valuesList)
    })
  })

  private valuesList = this.RULE("valuesList", () => {
    this.CONSUME(LParen)
    this.SUBRULE(this.expression)
    this.MANY(() => {
      this.CONSUME(Comma)
      this.SUBRULE1(this.expression)
    })
    this.CONSUME(RParen)
  })

  // ==========================================================================
  // UPDATE Statement
  // ==========================================================================

  private updateStatement = this.RULE("updateStatement", () => {
    this.CONSUME(Update)
    this.SUBRULE(this.tableName)
    // Optional alias, with optional AS (SqlParser.parseUpdate)
    this.OPTION2(() => {
      this.OPTION3(() => this.CONSUME(As))
      this.SUBRULE(this.identifier)
    })
    this.CONSUME(Set)
    this.SUBRULE(this.setClause)
    this.MANY(() => {
      this.CONSUME(Comma)
      this.SUBRULE1(this.setClause)
    })
    this.OPTION(() => {
      this.CONSUME(From)
      this.SUBRULE(this.tableRef)
      this.MANY1(() => {
        this.SUBRULE(this.joinClause)
      })
    })
    this.OPTION1(() => this.SUBRULE(this.whereClause))
  })

  private setClause = this.RULE("setClause", () => {
    this.SUBRULE(this.columnRef)
    this.CONSUME(Equals)
    this.SUBRULE(this.expression)
  })

  // ==========================================================================
  // DECLARE Statement
  // ==========================================================================

  private declareClause = this.RULE("declareClause", () => {
    this.CONSUME(Declare)
    this.SUBRULE(this.declareAssignment)
    this.MANY(() => {
      this.CONSUME(Comma)
      // A trailing comma may end the block: `DECLARE @lim := 1, t WHERE ...`
      this.OPTION({
        GATE: () => this.isDeclarationAhead(),
        DEF: () => this.SUBRULE1(this.declareAssignment),
      })
    })
  })

  // `[AUDITED|OVERRIDABLE]* @var` ahead? The markers are also valid table
  // names (`DECLARE @lim := 1, audited WHERE ...`); SqlParser
  // isMarkedDeclarationAhead treats them as markers only before a variable
  // (or SELECT / := for its error messages).
  private isDeclarationAhead(): boolean {
    let i = 1
    while (
      this.LA(i).tokenType === Audited ||
      this.LA(i).tokenType === Overridable
    ) {
      i++
    }
    return this.LA(i).tokenType === VariableReference
  }

  private declareAssignment = this.RULE("declareAssignment", () => {
    // DECLARE [OVERRIDABLE] [AUDITED] @x, markers in any order
    this.MANY(() => {
      this.OR([
        { ALT: () => this.CONSUME(Overridable) },
        { ALT: () => this.CONSUME(Audited) },
      ])
    })
    this.CONSUME(VariableReference)
    this.CONSUME(ColonEquals)
    this.SUBRULE(this.expression)
  })

  // ==========================================================================
  // CREATE Statement (dispatches to TABLE or MATERIALIZED VIEW)
  // ==========================================================================

  private createStatement = this.RULE("createStatement", () => {
    this.CONSUME(Create)
    this.OR([
      { ALT: () => this.SUBRULE(this.createTableBody) },
      { ALT: () => this.SUBRULE(this.createMaterializedViewBody) },
      { ALT: () => this.SUBRULE(this.createRemoteTableBody) },
      { ALT: () => this.SUBRULE(this.createLiveViewBody) },
      { ALT: () => this.SUBRULE(this.createViewBody) },
      { ALT: () => this.SUBRULE(this.createUserStatement) },
      { ALT: () => this.SUBRULE(this.createGroupStatement) },
      { ALT: () => this.SUBRULE(this.createServiceAccountStatement) },
      { ALT: () => this.SUBRULE(this.createResourceGroupStatement) },
    ])
  })

  private createViewBody = this.RULE("createViewBody", () => {
    this.OPTION(() => {
      this.CONSUME(Or)
      this.CONSUME(Replace)
    })
    this.CONSUME(View)
    this.OPTION1(() => {
      this.CONSUME(If)
      this.CONSUME(Not)
      this.CONSUME(Exists)
    })
    this.SUBRULE(this.stringOrQualifiedName)
    this.CONSUME(As)
    this.OR([
      {
        GATE: () => {
          const la2 = this.LA(2).tokenType
          return la2 === Select || la2 === With || la2 === Declare
        },
        ALT: () => {
          this.CONSUME(LParen)
          this.SUBRULE(this.selectStatement)
          this.CONSUME(RParen)
        },
      },
      {
        // (t [WHERE ...] [UNION ...]) — server parseDml implicit select
        ALT: () => {
          this.CONSUME1(LParen)
          this.SUBRULE(this.implicitSelectStatement)
          this.CONSUME1(RParen)
        },
      },
      { ALT: () => this.SUBRULE1(this.selectStatement) },
      {
        // Unparenthesised implicit select: CREATE VIEW v AS t WHERE ...
        GATE: () => this.LA(1).tokenType !== LParen,
        ALT: () => this.SUBRULE1(this.implicitSelectStatement),
      },
    ])
    // Trailing WITH AUDIT / OWNED BY in either order (Enterprise
    // EntSqlCompilerImpl.parseCreateViewExt)
    this.MANY({
      // WITH not followed by AUDIT starts a new (CTE) statement
      GATE: () =>
        this.LA(1).tokenType !== With || this.LA(2).tokenType === Audit,
      DEF: () => {
        this.OR1([
          {
            ALT: () => {
              this.CONSUME(With)
              this.CONSUME(Audit)
            },
          },
          {
            ALT: () => {
              this.CONSUME(Owned)
              this.CONSUME(By)
              this.SUBRULE(this.stringOrIdentifier)
            },
          },
        ])
      },
    })
  })

  private createTableBody = this.RULE("createTableBody", () => {
    this.OPTION(() => {
      this.OR([
        { ALT: () => this.CONSUME(Atomic) },
        {
          ALT: () => this.SUBRULE(this.batchClause),
        },
      ])
    })
    this.CONSUME(Table)
    this.OPTION1(() => {
      this.CONSUME(If)
      this.CONSUME(Not)
      this.CONSUME(Exists)
    })
    this.SUBRULE(this.stringOrQualifiedName)

    this.OR1([
      // CREATE TABLE AS (SELECT ...) | (t [WHERE ...] [UNION ...])
      {
        ALT: () => {
          this.CONSUME(As)
          this.CONSUME(LParen)
          this.OR7([
            {
              GATE: () => {
                const la1 = this.LA(1).tokenType
                return la1 === Select || la1 === With || la1 === Declare
              },
              ALT: () => this.SUBRULE(this.selectStatement),
            },
            { ALT: () => this.SUBRULE(this.implicitSelectStatement) },
          ])
          this.CONSUME(RParen)
          // `, CAST(...)` and `, INDEX(...)` in any order (server
          // SqlParser.parseCreateTable loops over both)
          this.MANY2(() => {
            this.CONSUME(Comma)
            this.OR8([
              { ALT: () => this.SUBRULE(this.castDefinition) },
              { ALT: () => this.SUBRULE(this.indexDefinition) },
            ])
          })
        },
      },
      // CREATE TABLE (col1 type1, col2 type2, ...) [, INDEX (col)]
      {
        ALT: () => {
          this.CONSUME1(LParen)
          this.SUBRULE(this.columnDefinition, { ARGS: [true] })
          this.MANY(() => {
            this.CONSUME2(Comma)
            this.SUBRULE1(this.columnDefinition, { ARGS: [true] })
          })
          this.CONSUME1(RParen)
          // Optional INDEX clause(s) after column list
          this.MANY1(() => {
            this.CONSUME3(Comma)
            this.SUBRULE1(this.indexDefinition)
          })
        },
      },
      // CREATE TABLE (LIKE other_table)
      {
        ALT: () => {
          this.CONSUME2(LParen)
          this.CONSUME(Like)
          this.SUBRULE(this.tableName)
          this.CONSUME2(RParen)
        },
      },
    ])

    // Optional TIMESTAMP designation
    this.OPTION2(() => {
      this.CONSUME(Timestamp)
      this.CONSUME4(LParen)
      this.SUBRULE1(this.columnRef)
      this.CONSUME4(RParen)
    })

    // Optional PARTITION BY
    this.OPTION3(() => {
      this.CONSUME(Partition)
      this.CONSUME(By)
      this.SUBRULE(this.partitionPeriod)
    })

    // Optional TTL (must come before WAL per Java order)
    this.OPTION4(() => this.SUBRULE(this.ttlClause))

    this.SUBRULE(this.optionalStoragePolicy)

    // Optional FORMAT { PARQUET | NATIVE } (before WAL)
    this.SUBRULE(this.optionalTableFormat)

    // Optional WAL / BYPASS WAL
    this.OPTION5(() => {
      this.OR3([
        {
          ALT: () => {
            this.CONSUME(Bypass)
            this.CONSUME(Wal)
          },
        },
        { ALT: () => this.CONSUME1(Wal) },
      ])
    })

    // Optional FORMAT { PARQUET | NATIVE } (after WAL)
    this.SUBRULE1(this.optionalTableFormat)

    // Optional WITH table parameters (comma-separated)
    // GATE: distinguish from WITH...AS (CTE) which starts the next statement.
    // Table params: WITH maxUncommittedRows=10
    // CTE:          WITH cte_name AS (SELECT ...)
    this.OPTION6({
      GATE: () => this.LA(1).tokenType === With && this.LA(3).tokenType !== As,
      DEF: () => {
        this.CONSUME(With)
        this.SUBRULE(this.tableParam)
        this.MANY4({
          // Stop before ", IN VOLUME" — the comma is consumed by OPTION7 instead
          GATE: () =>
            !(this.LA(1).tokenType === Comma && this.LA(2).tokenType === In),
          DEF: () => {
            this.CONSUME5(Comma)
            this.SUBRULE1(this.tableParam)
          },
        })
      },
    })

    // Optional IN VOLUME (preceded by comma when WITH clause is present)
    this.OPTION7(() => {
      this.OR4([
        {
          // ", IN VOLUME ..." after WITH clause
          GATE: () =>
            this.LA(1).tokenType === Comma && this.LA(2).tokenType === In,
          ALT: () => {
            this.CONSUME6(Comma)
            this.CONSUME(In)
          },
        },
        {
          // Standalone "IN VOLUME ..."
          ALT: () => this.CONSUME1(In),
        },
      ])
      this.CONSUME(Volume)
      this.OR6([
        { ALT: () => this.CONSUME(StringLiteral) },
        { ALT: () => this.SUBRULE5(this.identifier) },
      ])
    })

    // Optional DEDUP | DEDUPLICATE  UPSERT | SKIP  KEYS(...)
    this.OPTION8(() => {
      this.SUBRULE(this.dedupClause)
    })

    // Optional FORMAT { PARQUET | NATIVE } (after DEDUP UPSERT|SKIP KEYS)
    this.SUBRULE2(this.optionalTableFormat)

    // Optional OWNED BY and REPLICATE TO, in either order (Enterprise
    // EntSqlCompilerImpl.parseCreateTableTail)
    this.SUBRULE(this.optionalReplicateTo)
    this.OPTION9(() => {
      this.CONSUME(Owned)
      this.CONSUME1(By)
      this.SUBRULE(this.stringOrIdentifier)
    })
    this.SUBRULE1(this.optionalReplicateTo)
  })

  // CREATE REMOTE TABLE [IF NOT EXISTS] t FROM source TABLE 'sourceTable'
  //   [STORAGE POLICY(...)] [OWNED BY owner], the last two in either order
  // (Enterprise EntSqlCompilerImpl.createRemoteTable). The columns come from
  // the source table, so the statement lists none.
  private createRemoteTableBody = this.RULE("createRemoteTableBody", () => {
    this.CONSUME(Remote)
    this.CONSUME(Table)
    this.OPTION(() => {
      this.CONSUME(If)
      this.CONSUME(Not)
      this.CONSUME(Exists)
    })
    this.SUBRULE(this.stringOrQualifiedName)
    this.CONSUME(From)
    this.SUBRULE(this.stringOrIdentifier)
    this.CONSUME1(Table)
    this.CONSUME(StringLiteral)
    this.SUBRULE(this.optionalStoragePolicy)
    this.OPTION1(() => {
      this.CONSUME(Owned)
      this.CONSUME(By)
      this.SUBRULE1(this.stringOrIdentifier)
    })
    this.SUBRULE1(this.optionalStoragePolicy)
  })

  // REPLICATE TO { ( destination [, destination ...] ) | NONE } (Enterprise
  // EntSqlCompilerImpl.parseReplicateTo)
  private replicateToClause = this.RULE("replicateToClause", () => {
    this.CONSUME(Replicate)
    this.CONSUME(To)
    this.SUBRULE(this.replicationDestinations)
  })

  // Optional REPLICATE TO; optionality lives inside so callers only need a
  // SUBRULE (the CREATE bodies have no free OPTION index).
  private optionalReplicateTo = this.RULE("optionalReplicateTo", () => {
    this.OPTION(() => this.SUBRULE(this.replicateToClause))
  })

  // REPLICATION TO { ( destination [, ...] ) | NONE } after ALTER TABLE ... SET
  // or ALTER MATERIALIZED VIEW ... SET (Enterprise
  // EntSqlCompilerImpl.compileAlterSetReplication)
  private setReplicationClause = this.RULE("setReplicationClause", () => {
    this.CONSUME(Replication)
    this.CONSUME(To)
    this.SUBRULE(this.replicationDestinations)
  })

  // ( destination [, destination ...] ) [WITHOUT HA] | NONE. A destination is
  // `default` or a replication location name, optionally quoted. WITHOUT HA
  // marks a list that leaves out `default` on a node with high availability
  // (Enterprise EntSqlCompilerImpl.parseReplicationTarget).
  private replicationDestinations = this.RULE("replicationDestinations", () => {
    this.OR([
      { ALT: () => this.CONSUME(None) },
      {
        ALT: () => {
          this.CONSUME(LParen)
          this.SUBRULE(this.stringOrIdentifier)
          this.MANY(() => {
            this.CONSUME(Comma)
            this.SUBRULE1(this.stringOrIdentifier)
          })
          this.CONSUME(RParen)
          this.OPTION(() => {
            this.CONSUME(Without)
            this.CONSUME(Ha)
          })
        },
      },
    ])
  })

  // FORMAT { PARQUET | NATIVE } — the mandatory kind, shared by CREATE TABLE
  // (via optionalTableFormat) and ALTER TABLE ... SET FORMAT.
  private tableFormatKind = this.RULE("tableFormatKind", () => {
    this.CONSUME(Format)
    this.OR([
      { ALT: () => this.CONSUME(Parquet) },
      { ALT: () => this.CONSUME(Native) },
    ])
  })

  // Optional FORMAT clause; used in three positions in createTableBody.
  // Optionality lives inside the rule so the caller only needs a SUBRULE
  // (createTableBody has no free OPTION index).
  private optionalTableFormat = this.RULE("optionalTableFormat", () => {
    this.OPTION(() => this.SUBRULE(this.tableFormatKind))
  })

  private batchClause = this.RULE("batchClause", () => {
    this.CONSUME(Batch)
    this.CONSUME(NumberLiteral)
    this.OPTION(() => {
      this.CONSUME(O3MaxLag)
      this.OR([
        { ALT: () => this.CONSUME(DurationLiteral) },
        { ALT: () => this.CONSUME(StringLiteral) },
      ])
    })
  })

  // CREATE TABLE ... (DEDUP | DEDUPLICATE) (UPSERT | SKIP) KEYS(col, ...)
  private dedupClause = this.RULE("dedupClause", () => {
    this.SUBRULE(this.dedupKeyword)
    this.SUBRULE(this.dedupModeKeys)
  })

  // DEDUPLICATE is a server synonym of DEDUP (SqlKeywords.isDeduplicateKeyword)
  private dedupKeyword = this.RULE("dedupKeyword", () => {
    this.OR([
      { ALT: () => this.CONSUME(Dedup) },
      { ALT: () => this.CONSUME(Deduplicate) },
    ])
  })

  // (UPSERT | SKIP) KEYS(col, ...) — shared by CREATE TABLE and ALTER TABLE
  private dedupModeKeys = this.RULE("dedupModeKeys", () => {
    this.OR([
      { ALT: () => this.CONSUME(Upsert) },
      { ALT: () => this.CONSUME(Skip) },
    ])
    this.CONSUME(Keys)
    this.CONSUME(LParen)
    this.SUBRULE(this.keyColumn)
    this.MANY(() => {
      this.CONSUME(Comma)
      this.SUBRULE1(this.keyColumn)
    })
    this.CONSUME(RParen)
  })

  // A column of the table / view being defined or altered (DEDUP KEYS,
  // EXPIRE ROWS KEEP ... ON / PARTITION BY). Same as identifier, but its own
  // rule so autocomplete offers the columns in scope there.
  private keyColumn = this.RULE("keyColumn", () => {
    this.SUBRULE(this.identifier)
  })

  private createUserStatement = this.RULE("createUserStatement", () => {
    this.CONSUME(User)
    this.OPTION(() => {
      this.CONSUME(If)
      this.CONSUME(Not)
      this.CONSUME(Exists)
    })
    this.SUBRULE(this.qualifiedName)
    this.OPTION1(() => {
      this.CONSUME(With)
      this.OR([
        {
          ALT: () => {
            this.CONSUME(No)
            this.CONSUME(Password)
          },
        },
        {
          ALT: () => {
            this.CONSUME1(Password)
            this.SUBRULE1(this.passwordValue)
          },
        },
      ])
    })
  })

  private createGroupStatement = this.RULE("createGroupStatement", () => {
    this.CONSUME(Group)
    this.OPTION(() => {
      this.CONSUME(If)
      this.CONSUME(Not)
      this.CONSUME(Exists)
    })
    this.SUBRULE(this.qualifiedName)
    // Optional WITH EXTERNAL ALIAS 'ext_alias'
    this.OPTION1(() => {
      this.CONSUME(With)
      this.CONSUME(External)
      this.CONSUME(Alias)
      this.SUBRULE(this.stringOrIdentifier)
    })
  })

  private createServiceAccountStatement = this.RULE(
    "createServiceAccountStatement",
    () => {
      this.CONSUME(Service)
      this.CONSUME(Account)
      this.OPTION(() => {
        this.CONSUME(If)
        this.CONSUME(Not)
        this.CONSUME(Exists)
      })
      this.SUBRULE(this.qualifiedName)
      this.OPTION1(() => {
        this.CONSUME(With)
        this.OR([
          {
            ALT: () => {
              this.CONSUME(Password)
              this.SUBRULE1(this.passwordValue)
            },
          },
          {
            ALT: () => {
              this.CONSUME(No)
              this.CONSUME1(Password)
            },
          },
        ])
      })
      this.OPTION2(() => {
        this.CONSUME(Owned)
        this.CONSUME(By)
        this.SUBRULE(this.stringOrIdentifier)
      })
    },
  )

  private createMaterializedViewBody = this.RULE(
    "createMaterializedViewBody",
    () => {
      this.CONSUME(Materialized)
      this.CONSUME(View)
      this.OPTION(() => {
        this.CONSUME(If)
        this.CONSUME(Not)
        this.CONSUME(Exists)
      })
      this.SUBRULE(this.stringOrQualifiedName)
      this.OPTION1(() => {
        this.CONSUME(With)
        this.CONSUME(Base)
        this.SUBRULE1(this.stringOrQualifiedName)
      })
      // REFRESH [mode] [DEFERRED] [PERIOD(...)] — mode is optional
      // (SqlParser.parseCreateMatView); PERIOD is matched by OPTION3.
      this.OPTION2(() => {
        this.CONSUME(Refresh)
        this.OPTION5(() => this.SUBRULE(this.materializedViewRefresh))
      })
      this.OPTION3(() => {
        this.SUBRULE1(this.materializedViewPeriod)
      })
      this.CONSUME(As)
      // Body: (SELECT ...) | SELECT ... | (t [WHERE ...]) | t — server
      // parseDml reads a bare table as an implicit SELECT (OSS #7263).
      this.OR3([
        {
          GATE: () => {
            const la2 = this.LA(2).tokenType
            return la2 === Select || la2 === With || la2 === Declare
          },
          ALT: () => {
            this.CONSUME(LParen)
            this.SUBRULE(this.selectStatement)
            this.CONSUME(RParen)
          },
        },
        {
          ALT: () => {
            this.CONSUME2(LParen)
            this.SUBRULE(this.implicitSelectStatement)
            this.CONSUME2(RParen)
          },
        },
        { ALT: () => this.SUBRULE1(this.selectStatement) },
        {
          GATE: () => this.LA(1).tokenType !== LParen,
          ALT: () => this.SUBRULE1(this.implicitSelectStatement),
        },
      ])
      // Optional `, INDEX(col [CAPACITY n])` clauses (mat-view symbol indexes)
      this.MANY(() => {
        this.CONSUME(Comma)
        this.SUBRULE(this.indexDefinition)
      })
      this.OPTION6(() => {
        this.CONSUME(Timestamp)
        this.CONSUME1(LParen)
        this.SUBRULE2(this.columnRef)
        this.CONSUME1(RParen)
      })
      this.OPTION7(() => {
        this.SUBRULE(this.materializedViewPartition)
      })
      // TTL does not require PARTITION BY (SqlParserCallback.parseTtlSettings)
      this.OPTION4(() => this.SUBRULE(this.ttlClause))
      this.SUBRULE(this.optionalStoragePolicy)
      this.SUBRULE(this.optionalExpireRows)
      this.OPTION8(() => {
        this.CONSUME(In)
        this.CONSUME(Volume)
        this.OR2([
          { ALT: () => this.CONSUME(StringLiteral) },
          { ALT: () => this.SUBRULE3(this.identifier) },
        ])
      })
      // OWNED BY and REPLICATE TO in either order (Enterprise
      // EntSqlCompilerImpl.parseCreateTableTail)
      this.SUBRULE(this.optionalReplicateTo)
      this.OPTION9(() => {
        this.CONSUME(Owned)
        this.CONSUME1(By)
        this.SUBRULE(this.stringOrIdentifier)
      })
      this.SUBRULE1(this.optionalReplicateTo)
    },
  )

  // EXPIRE ROWS row-retention clause (materialized views):
  //   EXPIRE ROWS WHEN <predicate>
  //   EXPIRE ROWS KEEP LATEST [ON <ts>] PARTITION BY <cols>
  //   EXPIRE ROWS KEEP [<N>] (HIGHEST|LOWEST) ON <col> [PARTITION BY <cols>]
  //   [ CLEANUP EVERY <duration> ]
  // (server: SqlParser.parseExpireRowsClause; ON is required after HIGHEST|LOWEST)
  private expireRowsClause = this.RULE("expireRowsClause", () => {
    this.CONSUME(Expire)
    this.CONSUME(Rows)
    this.OR([
      // WHEN <predicate>
      {
        ALT: () => {
          this.CONSUME(When)
          // The predicate ends before `IN VOLUME` (server
          // expireRowsClauseBoundary); setExpression reads this flag.
          const outer = this.inExpireRowsPredicate
          this.inExpireRowsPredicate = true
          try {
            this.SUBRULE(this.expression)
          } finally {
            this.inExpireRowsPredicate = outer
          }
        },
      },
      // KEEP ...
      {
        ALT: () => {
          this.CONSUME(Keep)
          this.OR1([
            // KEEP LATEST [ON <ts>] PARTITION BY <cols>
            {
              ALT: () => {
                this.CONSUME(Latest)
                this.OPTION(() => {
                  this.CONSUME(On)
                  this.SUBRULE(this.keyColumn)
                })
                this.CONSUME(Partition)
                this.CONSUME(By)
                this.SUBRULE1(this.keyColumn)
                this.MANY(() => {
                  this.CONSUME(Comma)
                  this.SUBRULE2(this.keyColumn)
                })
              },
            },
            // KEEP [<N>] HIGHEST|LOWEST ON <col> [PARTITION BY <cols>]
            {
              ALT: () => {
                this.OPTION1(() => this.CONSUME(NumberLiteral))
                this.OR2([
                  { ALT: () => this.CONSUME(Highest) },
                  { ALT: () => this.CONSUME(Lowest) },
                ])
                this.CONSUME1(On)
                this.SUBRULE3(this.keyColumn)
                this.OPTION2(() => {
                  this.CONSUME1(Partition)
                  this.CONSUME1(By)
                  this.SUBRULE4(this.keyColumn)
                  this.MANY1(() => {
                    this.CONSUME1(Comma)
                    this.SUBRULE5(this.keyColumn)
                  })
                })
              },
            },
          ])
        },
      },
    ])
    // Optional CLEANUP EVERY <duration>
    this.OPTION3(() => {
      this.CONSUME(Cleanup)
      this.CONSUME(Every)
      this.CONSUME(DurationLiteral)
    })
  })

  // Optional EXPIRE ROWS clause; optionality lives inside so callers only need
  // a SUBRULE (createMaterializedViewBody has no free OPTION index).
  private optionalExpireRows = this.RULE("optionalExpireRows", () => {
    this.OPTION(() => this.SUBRULE(this.expireRowsClause))
  })

  private materializedViewRefresh = this.RULE("materializedViewRefresh", () => {
    this.OR([
      {
        ALT: () => {
          this.OR1([
            { ALT: () => this.CONSUME(Immediate) },
            { ALT: () => this.CONSUME(Manual) },
            // obsolete synonym of IMMEDIATE (not suggested)
            { ALT: () => this.CONSUME(Incremental) },
          ])
          this.OPTION(() => this.CONSUME(Deferred))
        },
      },
      // REFRESH DEFERRED (mode defaults to IMMEDIATE)
      { ALT: () => this.CONSUME2(Deferred) },
      {
        ALT: () => {
          this.CONSUME(Every)
          this.SUBRULE(this.intervalValue)
          this.OPTION1(() => this.CONSUME1(Deferred))
          this.OPTION2(() => {
            this.CONSUME(Start)
            this.SUBRULE1(this.stringOrIdentifier)
          })
          this.OPTION3(() => {
            this.CONSUME(Time)
            this.CONSUME(Zone)
            this.SUBRULE(this.timeZoneValue)
          })
        },
      },
    ])
  })

  private materializedViewPeriod = this.RULE("materializedViewPeriod", () => {
    this.CONSUME(Period)
    this.CONSUME(LParen)
    this.OR([
      {
        ALT: () => {
          this.CONSUME(Length)
          this.SUBRULE(this.intervalValue)
          this.OPTION(() => {
            this.CONSUME(Time)
            this.CONSUME(Zone)
            this.SUBRULE1(this.timeZoneValue)
          })
          this.OPTION1(() => {
            this.CONSUME(Delay)
            this.SUBRULE1(this.intervalValue)
          })
        },
      },
      {
        ALT: () => {
          this.CONSUME(Sample)
          this.CONSUME(By)
          this.CONSUME(Interval)
        },
      },
    ])
    this.CONSUME(RParen)
  })

  private materializedViewPartition = this.RULE(
    "materializedViewPartition",
    () => {
      this.CONSUME(Partition)
      this.CONSUME(By)
      this.SUBRULE(this.partitionPeriod)
    },
  )

  // TTL <n><unit> | TTL <n> <unit> where unit is HOUR(S)/DAY(S)/WEEK(S)/
  // MONTH(S)/YEAR(S) or a single letter h/d/w/m/y
  // (SqlParser.parseTtlHoursOrMonths, PartitionBy.ttlUnitFromString).
  private ttlClause = this.RULE("ttlClause", () => {
    this.CONSUME(Ttl)
    this.OR([
      { ALT: () => this.CONSUME(DurationLiteral) },
      {
        ALT: () => {
          this.CONSUME(NumberLiteral)
          this.OR1([
            { ALT: () => this.SUBRULE(this.storagePolicyTimeUnit) },
            {
              GATE: () => /^[hdwmy]$/i.test(this.LA(1).image),
              ALT: () => this.CONSUME(Identifier),
            },
          ])
        },
      },
    ])
  })

  // allowDoublePrecision: CREATE TABLE columns (SqlParser.toColumnType skips
  // PRECISION after DOUBLE). ALTER TABLE ADD COLUMN does not
  // (SqlCompilerImpl.addColumnWithType); autocomplete drops PRECISION there.
  private columnDefinition = this.RULE(
    "columnDefinition",
    (allowDoublePrecision?: boolean) => {
      // IS / ILIKE / DECLARE are reserved in expressions here but valid
      // column names on the server (not in SqlKeywords.KEYWORDS)
      this.OR6([
        { ALT: () => this.SUBRULE(this.identifier) },
        { ALT: () => this.CONSUME(Is, { LABEL: "keywordName" }) },
        { ALT: () => this.CONSUME(Ilike, { LABEL: "keywordName" }) },
        { ALT: () => this.CONSUME(Declare, { LABEL: "keywordName" }) },
      ])
      this.OR5({
        IGNORE_AMBIGUITIES: true,
        DEF: [
          {
            GATE: () => !!allowDoublePrecision && this.isDoublePrecision(),
            ALT: () => this.SUBRULE(this.doublePrecisionType),
          },
          { ALT: () => this.SUBRULE(this.dataType) },
        ],
      })
      // SYMBOL column options: CAPACITY n, CACHE|NOCACHE, INDEX [CAPACITY n]
      this.OPTION(() => {
        this.CONSUME(Capacity)
        this.CONSUME(NumberLiteral)
      })
      this.OPTION1(() => {
        this.OR([
          { ALT: () => this.CONSUME(Cache) },
          { ALT: () => this.CONSUME(Nocache) },
        ])
      })
      this.OPTION2(() => {
        this.CONSUME(Index)
        this.SUBRULE(this.indexTypeOptions)
      })
      // Optional PARQUET config
      this.OPTION4(() => this.SUBRULE(this.parquetConfig))
      this.SUBRULE(this.columnNullModifier, { ARGS: [allowDoublePrecision] })
    },
  )

  // `[PRECISION] [NOT] NULL` after a column type: parsed and ignored by the
  // server (SqlParser.parseCreateTableColumns, SqlCompilerImpl.addColumnWithType).
  // May match nothing. PRECISION only in CREATE TABLE (allowPrecision);
  // autocomplete drops PRECISION here (only offered after DOUBLE).
  private columnNullModifier = this.RULE(
    "columnNullModifier",
    (allowPrecision?: boolean) => {
      this.OPTION({
        GATE: () => !!allowPrecision,
        DEF: () => this.CONSUME(Precision),
      })
      this.OPTION1(() => {
        this.OPTION2(() => this.CONSUME(Not))
        this.CONSUME(Null)
      })
    },
  )

  // PARQUET( BLOOM_FILTER | encoding [, compression[(level)]] [, BLOOM_FILTER] )
  private parquetConfig = this.RULE("parquetConfig", () => {
    this.CONSUME(Parquet)
    this.CONSUME(LParen)
    this.OR([
      // PARQUET(BLOOM_FILTER)
      {
        GATE: () => this.LA(1).tokenType === BloomFilter,
        ALT: () => this.CONSUME(BloomFilter),
      },
      // PARQUET(encoding [, compression[(level)]] [, BLOOM_FILTER])
      {
        ALT: () => {
          this.SUBRULE(this.parquetEncoding)
          this.OPTION(() => {
            this.CONSUME(Comma)
            this.OR1([
              // , BLOOM_FILTER
              {
                GATE: () => this.LA(1).tokenType === BloomFilter,
                ALT: () => this.CONSUME1(BloomFilter),
              },
              // , compression[(level)] [, BLOOM_FILTER]
              {
                ALT: () => {
                  this.SUBRULE(this.parquetCompression)
                  // optional compression level: (N)
                  this.OPTION1(() => {
                    this.CONSUME1(LParen)
                    this.CONSUME(NumberLiteral)
                    this.CONSUME1(RParen)
                  })
                  // optional , BLOOM_FILTER
                  this.OPTION2(() => {
                    this.CONSUME1(Comma)
                    this.CONSUME2(BloomFilter)
                  })
                },
              },
            ])
          })
        },
      },
    ])
    this.CONSUME(RParen)
  })

  private parquetEncoding = this.RULE("parquetEncoding", () => {
    this.OR([
      { ALT: () => this.CONSUME(Plain) },
      { ALT: () => this.CONSUME(RleDictionary) },
      { ALT: () => this.CONSUME(DeltaBinaryPacked) },
      { ALT: () => this.CONSUME(DeltaLengthByteArray) },
      { ALT: () => this.CONSUME(ByteStreamSplit) },
      { ALT: () => this.CONSUME(Default) },
    ])
  })

  private parquetCompression = this.RULE("parquetCompression", () => {
    this.OR([
      { ALT: () => this.CONSUME(Uncompressed) },
      { ALT: () => this.CONSUME(Snappy) },
      { ALT: () => this.CONSUME(Gzip) },
      { ALT: () => this.CONSUME(Brotli) },
      { ALT: () => this.CONSUME(Zstd) },
      { ALT: () => this.CONSUME(Lz4Raw) },
      { ALT: () => this.CONSUME(Default) },
    ])
  })

  // Wrapper that makes STORAGE POLICY optional. Used by host rules that have
  // already exhausted OPTION1..OPTION9 occurrence numbers (chevrotain limit).
  private optionalStoragePolicy = this.RULE("optionalStoragePolicy", () => {
    this.OPTION(() => this.SUBRULE(this.storagePolicy))
  })

  // STORAGE POLICY(TO PARQUET <ttl>, TO REMOTE <ttl>, DROP LOCAL <ttl>, DROP REMOTE <ttl>)
  private storagePolicy = this.RULE("storagePolicy", () => {
    this.CONSUME(Storage)
    this.CONSUME(Policy)
    this.CONSUME(LParen)
    this.OPTION(() => {
      this.SUBRULE(this.storagePolicyClause)
      this.MANY(() => {
        this.CONSUME(Comma)
        this.SUBRULE1(this.storagePolicyClause)
      })
    })
    this.CONSUME(RParen)
  })

  private storagePolicyClause = this.RULE("storagePolicyClause", () => {
    this.OR([
      {
        ALT: () => {
          this.CONSUME(To)
          this.OR1([
            { ALT: () => this.CONSUME(Parquet) },
            { ALT: () => this.CONSUME(Remote) },
          ])
          this.SUBRULE(this.storagePolicyTtl)
        },
      },
      {
        ALT: () => {
          this.CONSUME(Drop)
          this.OR2([
            { ALT: () => this.CONSUME(Local) },
            { ALT: () => this.CONSUME1(Remote) },
          ])
          this.SUBRULE1(this.storagePolicyTtl)
        },
      },
    ])
  })

  private storagePolicyTtl = this.RULE("storagePolicyTtl", () => {
    this.OR([
      // Short form: combined number + unit suffix, e.g. 2Y, 12h, 30d
      { ALT: () => this.CONSUME(DurationLiteral) },
      // Long form: separate number and unit, e.g. 7 DAYS, 1 MONTH.
      // The unit is REQUIRED — QuestDB rejects a bare `<number>` with
      // "invalid unit, expected 'HOUR(S)', 'DAY(S)', ...".
      {
        ALT: () => {
          this.CONSUME(NumberLiteral)
          this.SUBRULE(this.storagePolicyTimeUnit)
        },
      },
    ])
  })

  private storagePolicyTimeUnit = this.RULE("storagePolicyTimeUnit", () => {
    this.OR([
      { ALT: () => this.CONSUME(Hours) },
      { ALT: () => this.CONSUME(Days) },
      { ALT: () => this.CONSUME(Weeks) },
      { ALT: () => this.CONSUME(Months) },
      { ALT: () => this.CONSUME(Years) },
      { ALT: () => this.CONSUME(Hour) },
      { ALT: () => this.CONSUME(Day) },
      { ALT: () => this.CONSUME(Week) },
      { ALT: () => this.CONSUME(Month) },
      { ALT: () => this.CONSUME(Year) },
    ])
  })

  private castDefinition = this.RULE("castDefinition", () => {
    this.CONSUME(Cast)
    this.CONSUME(LParen)
    this.SUBRULE(this.columnRef)
    this.CONSUME(As)
    // SqlParser.toColumnType: DOUBLE PRECISION is DOUBLE
    this.OR({
      IGNORE_AMBIGUITIES: true,
      DEF: [
        {
          GATE: () => this.isDoublePrecision(),
          ALT: () => this.SUBRULE(this.doublePrecisionType),
        },
        { ALT: () => this.SUBRULE(this.dataType) },
      ],
    })
    // SYMBOL options (SqlParser.parseCreateTableCastDef)
    this.OPTION(() => {
      this.CONSUME(Capacity)
      this.CONSUME(NumberLiteral)
    })
    this.OPTION1(() => {
      this.OR1([
        { ALT: () => this.CONSUME(Cache) },
        { ALT: () => this.CONSUME(Nocache) },
      ])
    })
    this.CONSUME(RParen)
  })

  // Shared index options (#6861 posting index):
  //   [TYPE (POSTING [DELTA|EF] | BITMAP | NONE)] [INCLUDE (cols)] [CAPACITY n]
  // Used by both column-level `INDEX …` and table-level `INDEX(col …)`.
  private indexTypeOptions = this.RULE("indexTypeOptions", () => {
    this.OPTION(() => {
      this.CONSUME(Type)
      this.OR([
        {
          ALT: () => {
            this.CONSUME(Posting)
            this.OPTION1(() =>
              this.OR1([
                { ALT: () => this.CONSUME(Delta) },
                { ALT: () => this.CONSUME(Ef) },
              ]),
            )
          },
        },
        // IndexType.valueOf also takes POSTING_DELTA / POSTING_EF
        { ALT: () => this.CONSUME(PostingDelta) },
        { ALT: () => this.CONSUME(PostingEf) },
        { ALT: () => this.CONSUME(Bitmap) },
        { ALT: () => this.CONSUME(None) },
      ])
    })
    this.OPTION2(() => {
      this.CONSUME(Include)
      this.CONSUME(LParen)
      this.SUBRULE(this.identifier)
      this.MANY(() => {
        this.CONSUME(Comma)
        this.SUBRULE1(this.identifier)
      })
      this.CONSUME(RParen)
    })
    this.OPTION3(() => {
      this.CONSUME(Capacity)
      this.CONSUME(NumberLiteral)
    })
  })

  private indexDefinition = this.RULE("indexDefinition", () => {
    this.CONSUME(Index)
    this.CONSUME(LParen)
    this.SUBRULE(this.columnRef)
    this.SUBRULE(this.indexTypeOptions)
    this.CONSUME(RParen)
  })

  private tableParamName = this.RULE("tableParamName", () => {
    this.SUBRULE(this.identifier)
  })

  private tableParam = this.RULE("tableParam", () => {
    this.SUBRULE(this.tableParamName)
    this.OPTION(() => {
      this.CONSUME(Equals)
      this.SUBRULE(this.expression)
    })
  })

  // ==========================================================================
  // LIVE VIEW statements
  // ==========================================================================

  private createLiveViewBody = this.RULE("createLiveViewBody", () => {
    this.CONSUME(Live)
    this.CONSUME(View)
    this.OPTION(() => {
      this.CONSUME(If)
      this.CONSUME(Not)
      this.CONSUME(Exists)
    })
    this.SUBRULE(this.stringOrQualifiedName)
    this.CONSUME(Flush)
    this.CONSUME(Every)
    this.CONSUME(DurationLiteral)
    // Optional clauses (any order): IN MEMORY <dur>, PARTITION BY <unit>,
    // START FROM (NOW | BEGINNING | '<timestamp>').
    this.MANY(() => {
      this.OR([
        {
          ALT: () => {
            this.CONSUME(In)
            this.CONSUME(Memory)
            this.CONSUME1(DurationLiteral)
          },
        },
        {
          ALT: () => {
            this.CONSUME(Partition)
            this.CONSUME(By)
            this.SUBRULE(this.partitionPeriod)
          },
        },
        {
          ALT: () => {
            this.CONSUME(Start)
            this.CONSUME(From)
            this.OR1([
              { ALT: () => this.CONSUME(Beginning) },
              { ALT: () => this.CONSUME(StringLiteral) },
              // NOW is a registered constant token (see grammar/constants.ts);
              // this also lets autocomplete/highlighting treat it as a keyword.
              { ALT: () => this.CONSUME(Now) },
            ])
          },
        },
      ])
    })
    this.CONSUME(As)
    // Parens are optional (QuestDB accepts a bare SELECT), like CREATE VIEW.
    this.OR2([
      {
        GATE: () => {
          const la2 = this.LA(2).tokenType
          return la2 === Select || la2 === With || la2 === Declare
        },
        ALT: () => {
          this.CONSUME1(LParen)
          this.SUBRULE(this.selectStatement)
          this.CONSUME1(RParen)
        },
      },
      { ALT: () => this.SUBRULE1(this.selectStatement) },
    ])
    this.OPTION1(() => {
      this.CONSUME(Owned)
      this.CONSUME1(By)
      this.SUBRULE(this.stringOrIdentifier)
    })
  })

  private dropLiveViewStatement = this.RULE("dropLiveViewStatement", () => {
    this.CONSUME(Live)
    this.CONSUME(View)
    this.OPTION(() => {
      this.CONSUME(If)
      this.CONSUME(Exists)
    })
    this.SUBRULE(this.stringOrQualifiedName)
  })

  private alterLiveViewStatement = this.RULE("alterLiveViewStatement", () => {
    this.CONSUME(Live)
    this.CONSUME(View)
    this.SUBRULE(this.tableName)
    this.OR([
      {
        // RESUME WAL [FROM (TXN|TRANSACTION) <n>]
        ALT: () => {
          this.CONSUME(Resume)
          this.CONSUME(Wal)
          this.OPTION(() => {
            this.CONSUME(From)
            this.OR1([
              { ALT: () => this.CONSUME(Txn) },
              { ALT: () => this.CONSUME(Transaction) },
            ])
            this.CONSUME(NumberLiteral)
          })
        },
      },
      {
        // SUSPEND WAL [WITH (<code>|'<str>'), '<message>']
        ALT: () => {
          this.CONSUME(Suspend)
          this.CONSUME1(Wal)
          this.OPTION1(() => {
            this.CONSUME(With)
            this.OR2([
              { ALT: () => this.CONSUME1(NumberLiteral) },
              { ALT: () => this.CONSUME(StringLiteral) },
            ])
            this.CONSUME(Comma)
            this.CONSUME1(StringLiteral)
          })
        },
      },
    ])
  })

  // OVER(... ) / WINDOW spec ANCHOR clause:
  //   ANCHOR EXPRESSION <expr>  |  ANCHOR DAILY '<HH:MM>' ['<tz>']
  private anchorClause = this.RULE("anchorClause", () => {
    this.CONSUME(Anchor)
    this.OR([
      {
        ALT: () => {
          this.CONSUME(Expression)
          this.SUBRULE(this.expression)
        },
      },
      {
        ALT: () => {
          this.CONSUME(Daily)
          this.CONSUME(StringLiteral)
          this.OPTION(() => this.CONSUME1(StringLiteral))
        },
      },
    ])
  })

  private partitionPeriod = this.RULE("partitionPeriod", () => {
    this.OR([
      { ALT: () => this.CONSUME(None) },
      { ALT: () => this.CONSUME(Hour) },
      { ALT: () => this.CONSUME(Day) },
      { ALT: () => this.CONSUME(Week) },
      { ALT: () => this.CONSUME(Month) },
      { ALT: () => this.CONSUME(Year) },
    ])
  })

  private timeUnit = this.RULE("timeUnit", () => {
    this.OR([
      { ALT: () => this.CONSUME(Hours) },
      { ALT: () => this.CONSUME(Days) },
      { ALT: () => this.CONSUME(Weeks) },
      { ALT: () => this.CONSUME(Months) },
      { ALT: () => this.CONSUME(Years) },
      { ALT: () => this.CONSUME(Hour) },
      { ALT: () => this.CONSUME(Day) },
      { ALT: () => this.CONSUME(Week) },
      { ALT: () => this.CONSUME(Month) },
      { ALT: () => this.CONSUME(Year) },
      { ALT: () => this.CONSUME(Minute) },
      { ALT: () => this.CONSUME(Minutes) },
      { ALT: () => this.CONSUME(Second) },
      { ALT: () => this.CONSUME(Seconds) },
      { ALT: () => this.CONSUME(Millisecond) },
      { ALT: () => this.CONSUME(Milliseconds) },
      { ALT: () => this.CONSUME(Microsecond) },
      { ALT: () => this.CONSUME(Microseconds) },
      { ALT: () => this.CONSUME(Nanosecond) },
      { ALT: () => this.CONSUME(Nanoseconds) },
    ])
  })

  // ==========================================================================
  // ALTER TABLE Statement
  // ==========================================================================

  private alterStatement = this.RULE("alterStatement", () => {
    this.CONSUME(Alter)
    this.OR([
      { ALT: () => this.SUBRULE(this.alterTableStatement) },
      { ALT: () => this.SUBRULE(this.alterMaterializedViewStatement) },
      { ALT: () => this.SUBRULE(this.alterLiveViewStatement) },
      { ALT: () => this.SUBRULE(this.alterViewStatement) },
      { ALT: () => this.SUBRULE(this.alterUserStatement) },
      { ALT: () => this.SUBRULE(this.alterServiceAccountStatement) },
      { ALT: () => this.SUBRULE(this.alterGroupStatement) },
      { ALT: () => this.SUBRULE(this.alterResourceGroupStatement) },
    ])
  })

  private alterGroupStatement = this.RULE("alterGroupStatement", () => {
    this.CONSUME(Group)
    this.SUBRULE(this.qualifiedName)
    this.OR([
      {
        ALT: () => {
          this.CONSUME(With)
          this.CONSUME(External)
          this.CONSUME(Alias)
          this.SUBRULE(this.stringOrIdentifier)
        },
      },
      {
        ALT: () => {
          this.CONSUME(Drop)
          this.CONSUME1(External)
          this.CONSUME1(Alias)
          this.SUBRULE1(this.stringOrIdentifier)
        },
      },
      {
        ALT: () => {
          this.CONSUME(Set)
          this.CONSUME(Memory)
          this.CONSUME(Limit)
          this.SUBRULE(this.memoryLimit)
        },
      },
      { ALT: () => this.SUBRULE(this.principalResourceGroupAction) },
    ])
  })

  private alterViewStatement = this.RULE("alterViewStatement", () => {
    this.CONSUME(View)
    this.SUBRULE(this.stringOrQualifiedName)
    this.CONSUME(As)
    // Same body forms as CREATE VIEW (server parseViewSql → parseDml)
    this.OR([
      {
        GATE: () => {
          const la2 = this.LA(2).tokenType
          return la2 === Select || la2 === With || la2 === Declare
        },
        ALT: () => {
          this.CONSUME(LParen)
          this.SUBRULE(this.selectStatement)
          this.CONSUME(RParen)
        },
      },
      {
        ALT: () => {
          this.CONSUME1(LParen)
          this.SUBRULE(this.implicitSelectStatement)
          this.CONSUME1(RParen)
        },
      },
      { ALT: () => this.SUBRULE1(this.selectStatement) },
      {
        GATE: () => this.LA(1).tokenType !== LParen,
        ALT: () => this.SUBRULE1(this.implicitSelectStatement),
      },
    ])
  })

  private alterUserStatement = this.RULE("alterUserStatement", () => {
    this.CONSUME(User)
    this.SUBRULE(this.qualifiedName)
    this.SUBRULE(this.alterUserAction)
  })

  private alterServiceAccountStatement = this.RULE(
    "alterServiceAccountStatement",
    () => {
      this.CONSUME(Service)
      this.CONSUME(Account)
      this.SUBRULE(this.qualifiedName)
      this.SUBRULE(this.alterUserAction)
    },
  )

  private alterUserAction = this.RULE("alterUserAction", () => {
    this.OR([
      { ALT: () => this.SUBRULE(this.principalResourceGroupAction) },
      { ALT: () => this.CONSUME(Enable) },
      { ALT: () => this.CONSUME(Disable) },
      {
        ALT: () => {
          this.CONSUME(Set)
          this.CONSUME(Memory)
          this.CONSUME(Limit)
          this.SUBRULE(this.memoryLimit)
        },
      },
      {
        ALT: () => {
          this.CONSUME(With)
          this.OR1([
            {
              ALT: () => {
                this.CONSUME(No)
                this.CONSUME(Password)
              },
            },
            {
              ALT: () => {
                this.CONSUME1(Password)
                this.SUBRULE(this.passwordValue)
              },
            },
          ])
        },
      },
      {
        ALT: () => {
          this.CONSUME(Create)
          this.CONSUME(Token)
          this.CONSUME(Type)
          this.OR2([
            {
              ALT: () => {
                this.CONSUME(Jwk)
                this.OPTION3(() => {
                  this.CONSUME2(With)
                  this.CONSUME(Public)
                  this.CONSUME(Key)
                  this.CONSUME(Identifier)
                  this.CONSUME3(StringLiteral)
                  this.CONSUME1(Identifier)
                  this.CONSUME4(StringLiteral)
                })
              },
            },
            {
              ALT: () => {
                this.CONSUME(Rest)
                this.OPTION(() => {
                  this.CONSUME1(With)
                  this.CONSUME(Ttl)
                  this.OR5([
                    { ALT: () => this.CONSUME(DurationLiteral) },
                    { ALT: () => this.CONSUME2(StringLiteral) },
                  ])
                })
                // REFRESH / TRANSIENT in any order (EntSqlCompilerImpl
                // CREATE TOKEN TYPE REST loop)
                this.MANY(() => {
                  this.OR7([
                    { ALT: () => this.CONSUME(Refresh) },
                    { ALT: () => this.CONSUME(Transient) },
                  ])
                })
              },
            },
          ])
        },
      },
      {
        ALT: () => {
          this.CONSUME(Drop)
          this.CONSUME1(Token)
          this.CONSUME1(Type)
          this.OR3([
            { ALT: () => this.CONSUME1(Jwk) },
            {
              ALT: () => {
                this.CONSUME1(Rest)
                this.OPTION2(() => {
                  this.OR4([
                    { ALT: () => this.CONSUME(Identifier) },
                    { ALT: () => this.CONSUME1(StringLiteral) },
                  ])
                })
              },
            },
          ])
        },
      },
    ])
  })

  private memoryLimit = this.RULE("memoryLimit", () => {
    this.OR([
      // quoted form: '64M', 'UNLIMITED' (parseMemoryLimit unquotes)
      { ALT: () => this.CONSUME(StringLiteral) },
      { ALT: () => this.CONSUME(Unlimited) },
      { ALT: () => this.CONSUME(DurationLiteral) },
      {
        ALT: () => {
          this.CONSUME(NumberLiteral)
          this.OPTION(() => this.CONSUME(Identifier))
        },
      },
    ])
  })

  private alterTableStatement = this.RULE("alterTableStatement", () => {
    this.CONSUME(Table)
    this.SUBRULE(this.tableNameOrString)
    this.SUBRULE(this.alterTableAction)
  })

  private alterTableAction = this.RULE("alterTableAction", () => {
    this.OR([
      // ADD [COLUMN] [IF NOT EXISTS] col type [, [IF NOT EXISTS] col type ...]
      {
        ALT: () => {
          this.CONSUME(Add)
          this.SUBRULE(this.alterTableAddColumns)
        },
      },
      // DROP (COLUMN ... | PARTITION ... | STORAGE POLICY)
      {
        ALT: () => {
          this.CONSUME(Drop)
          this.OR1([
            // DROP COLUMN
            {
              ALT: () => {
                this.CONSUME1(Column)
                this.SUBRULE(this.columnRef)
                this.MANY1(() => {
                  this.CONSUME1(Comma)
                  this.SUBRULE1(this.columnRef)
                })
              },
            },
            // DROP PARTITION LIST or WHERE
            {
              ALT: () => {
                this.CONSUME(Partition)
                this.OR8([
                  {
                    ALT: () => {
                      this.CONSUME(List)
                      this.CONSUME(StringLiteral)
                      this.MANY2(() => {
                        this.CONSUME2(Comma)
                        this.CONSUME1(StringLiteral)
                      })
                    },
                  },
                  {
                    ALT: () => {
                      this.CONSUME(Where)
                      this.SUBRULE(this.expression)
                    },
                  },
                ])
              },
            },
            // DROP STORAGE POLICY
            {
              ALT: () => {
                this.CONSUME(Storage)
                this.CONSUME(Policy)
              },
            },
          ])
        },
      },
      // RENAME COLUMN
      {
        ALT: () => {
          this.CONSUME(Rename)
          this.CONSUME2(Column)
          this.SUBRULE2(this.columnRef)
          this.CONSUME(To)
          this.SUBRULE3(this.identifier)
          // `, old TO new` pairs (SqlCompilerImpl.alterTableRenameColumn)
          this.MANY6(() => {
            this.CONSUME6(Comma)
            this.SUBRULE4(this.columnRef)
            this.CONSUME1(To)
            this.SUBRULE4(this.identifier)
          })
        },
      },
      // ALTER COLUMN (for TYPE, ADD INDEX, CACHE/NOCACHE)
      {
        ALT: () => {
          this.CONSUME1(Alter)
          this.CONSUME3(Column)
          this.SUBRULE3(this.columnRef)
          this.OR9([
            {
              ALT: () => {
                this.CONSUME(Type)
                this.SUBRULE(this.dataType)
                // Optional CAPACITY for SYMBOL type
                this.OPTION4(() => {
                  this.CONSUME1(Capacity)
                  this.CONSUME4(NumberLiteral)
                })
                // Optional CACHE/NOCACHE
                this.OPTION5(() => this.CONSUME1(Cache))
                this.OPTION6(() => this.CONSUME1(Nocache))
                this.SUBRULE(this.alterColumnTypeIndex)
                this.SUBRULE(this.columnNullModifier)
              },
            },
            {
              ALT: () => {
                this.CONSUME1(Add)
                this.CONSUME(Index)
                // TYPE POSTING [DELTA|EF] | BITMAP | NONE, INCLUDE(cols), CAPACITY n (#6861)
                this.SUBRULE(this.indexTypeOptions)
              },
            },
            {
              ALT: () => {
                this.CONSUME1(Drop)
                this.CONSUME1(Index)
              },
            },
            {
              ALT: () => {
                this.CONSUME(Symbol)
                this.CONSUME(Capacity)
                this.CONSUME(NumberLiteral)
              },
            },
            { ALT: () => this.CONSUME(Cache) },
            { ALT: () => this.CONSUME(Nocache) },
            // SET PARQUET(...)
            {
              ALT: () => {
                this.CONSUME(Set)
                this.SUBRULE(this.parquetConfig)
              },
            },
          ])
        },
      },
      // ATTACH PARTITION LIST
      {
        ALT: () => {
          this.CONSUME(Attach)
          this.CONSUME1(Partition)
          this.CONSUME1(List)
          this.CONSUME2(StringLiteral)
          this.MANY3(() => {
            this.CONSUME3(Comma)
            this.CONSUME3(StringLiteral)
          })
        },
      },
      // DETACH PARTITION LIST
      {
        ALT: () => {
          this.CONSUME(Detach)
          this.CONSUME2(Partition)
          this.OR2([
            {
              ALT: () => {
                this.CONSUME2(List)
                this.CONSUME4(StringLiteral)
                this.MANY4(() => {
                  this.CONSUME4(Comma)
                  this.CONSUME5(StringLiteral)
                })
              },
            },
            {
              ALT: () => {
                this.CONSUME2(Where)
                this.SUBRULE2(this.expression)
              },
            },
          ])
        },
      },
      // SQUASH PARTITIONS
      {
        ALT: () => {
          this.CONSUME(Squash)
          this.CONSUME(Partitions)
        },
      },
      // FORCE (DROP PARTITION LIST ... | REINDEX PARQUET ...)
      { ALT: () => this.SUBRULE(this.alterTableForceAction) },
      // COMPACT (CANCEL | [BASE | RESIDUAL] PARTITION ...)
      { ALT: () => this.SUBRULE(this.alterTableCompactAction) },
      // SET (PARAM ... | TTL ... | TYPE WAL ... | STORAGE POLICY ...)
      {
        ALT: () => {
          this.CONSUME(Set)
          this.OR3([
            // SET PARAM
            {
              ALT: () => {
                this.CONSUME(Param)
                this.SUBRULE(this.tableParam)
                this.MANY5(() => {
                  this.CONSUME5(Comma)
                  this.SUBRULE1(this.tableParam)
                })
              },
            },
            // SET TTL
            {
              ALT: () => {
                this.CONSUME(Ttl)
                this.OR7([
                  { ALT: () => this.CONSUME(DurationLiteral) },
                  {
                    ALT: () => {
                      this.CONSUME1(NumberLiteral)
                      this.OPTION9(() => {
                        this.SUBRULE(this.timeUnit)
                      })
                    },
                  },
                ])
              },
            },
            // SET TYPE [BYPASS] WAL
            {
              ALT: () => {
                this.CONSUME1(Type)
                this.OPTION3(() => this.CONSUME2(Bypass))
                this.CONSUME3(Wal)
              },
            },
            // SET STORAGE POLICY(...)
            { ALT: () => this.SUBRULE(this.storagePolicy) },
            // SET FORMAT { PARQUET | NATIVE }
            { ALT: () => this.SUBRULE(this.tableFormatKind) },
            // SET REPLICATION TO (...) | NONE (Enterprise)
            { ALT: () => this.SUBRULE(this.setReplicationClause) },
          ])
        },
      },
      // (DEDUP | DEDUPLICATE) (DISABLE | [ENABLE] (UPSERT | SKIP) KEYS (...))
      // ENABLE is optional on the server since v7.3
      // (SqlCompilerImpl.alterTableDedupEnable).
      {
        ALT: () => {
          this.SUBRULE(this.dedupKeyword)
          this.OR6([
            { ALT: () => this.CONSUME(Disable) },
            {
              ALT: () => {
                this.OPTION2(() => this.CONSUME(Enable))
                this.SUBRULE(this.dedupModeKeys)
              },
            },
          ])
        },
      },
      // SUSPEND WAL [WITH code/tag, 'message']
      {
        ALT: () => {
          this.CONSUME(Suspend)
          this.CONSUME1(Wal)
          this.OPTION7(() => {
            this.CONSUME(With)
            this.OR4([
              { ALT: () => this.CONSUME2(NumberLiteral) },
              { ALT: () => this.CONSUME6(StringLiteral) },
            ])
            this.CONSUME7(Comma)
            this.CONSUME7(StringLiteral)
          })
        },
      },
      // RESUME REMOTE FROM [source] TABLE 'sourceTable' ... (Enterprise)
      { ALT: () => this.SUBRULE(this.resumeRemoteAction) },
      // RESUME WAL [FROM TXN/TRANSACTION number]
      {
        ALT: () => {
          this.CONSUME1(Resume)
          this.CONSUME2(Wal)
          this.OPTION8(() => {
            this.CONSUME(From)
            this.OR5([
              { ALT: () => this.CONSUME(Txn) },
              { ALT: () => this.CONSUME(Transaction) },
            ])
            this.CONSUME3(NumberLiteral)
          })
        },
      },
      // REBASE WAL [INTO '<targetDir>']
      {
        ALT: () => {
          this.CONSUME(Rebase)
          this.CONSUME4(Wal)
          this.OPTION1(() => {
            this.CONSUME(Into)
            this.CONSUME8(StringLiteral)
          })
        },
      },
      // CONVERT PARTITION
      {
        ALT: () => {
          this.CONSUME(Convert)
          this.CONSUME3(Partition)
          this.SUBRULE7(this.convertPartitionTarget)
        },
      },
      // ENABLE STORAGE POLICY
      {
        ALT: () => {
          this.CONSUME(Enable)
          this.CONSUME1(Storage)
          this.CONSUME1(Policy)
        },
      },
      // DISABLE STORAGE POLICY
      {
        ALT: () => {
          this.CONSUME(Disable)
          this.CONSUME2(Storage)
          this.CONSUME2(Policy)
        },
      },
    ])
  })

  // ALTER TABLE ADD [COLUMN] [IF NOT EXISTS] col type [, [IF NOT EXISTS] col type]
  // (SqlCompilerImpl.alterTableAddColumn: COLUMN optional, IF NOT EXISTS per column)
  private alterTableAddColumns = this.RULE("alterTableAddColumns", () => {
    this.OPTION(() => this.CONSUME(Column))
    this.SUBRULE(this.addColumnItem)
    this.MANY(() => {
      this.CONSUME(Comma)
      this.SUBRULE1(this.addColumnItem)
    })
    // Enterprise addColumnSuffix: OWNED BY user|group
    this.OPTION1(() => {
      this.CONSUME(Owned)
      this.CONSUME(By)
      this.SUBRULE(this.stringOrIdentifier)
    })
  })

  private addColumnItem = this.RULE("addColumnItem", () => {
    this.OPTION(() => {
      this.CONSUME(If)
      this.CONSUME(Not)
      this.CONSUME(Exists)
    })
    this.SUBRULE(this.columnDefinition)
  })

  // ALTER COLUMN .. TYPE SYMBOL .. [INDEX [TYPE ..] [CAPACITY n]]
  // (SqlCompilerImpl.addColumnWithType). May match nothing.
  private alterColumnTypeIndex = this.RULE("alterColumnTypeIndex", () => {
    this.OPTION(() => {
      this.CONSUME(Index)
      this.SUBRULE(this.indexTypeOptions)
    })
  })

  // FORCE DROP PARTITION LIST '<p>' [, ...]
  // FORCE REINDEX PARQUET [COLUMN <col>] [PARTITION LIST '<p>' [, ...]]
  private alterTableForceAction = this.RULE("alterTableForceAction", () => {
    this.CONSUME(Force)
    this.OR([
      {
        ALT: () => {
          this.CONSUME(Drop)
          this.CONSUME(Partition)
          this.CONSUME(List)
          this.CONSUME(StringLiteral)
          this.MANY(() => {
            this.CONSUME(Comma)
            this.CONSUME1(StringLiteral)
          })
        },
      },
      {
        ALT: () => {
          this.CONSUME(Reindex)
          this.CONSUME(Parquet)
          this.OPTION(() => {
            this.CONSUME(Column)
            this.SUBRULE(this.identifier)
          })
          this.OPTION1(() => {
            this.CONSUME1(Partition)
            this.CONSUME1(List)
            this.CONSUME2(StringLiteral)
            this.MANY1(() => {
              this.CONSUME1(Comma)
              this.CONSUME3(StringLiteral)
            })
          })
        },
      },
    ])
  })

  // COMPACT [BASE | RESIDUAL] PARTITION { LIST '<p>' [, ...] | WHERE <expr> }
  // COMPACT CANCEL
  // Enterprise cold storage (EntSqlCompilerImpl.compileCompactPartition)
  private alterTableCompactAction = this.RULE("alterTableCompactAction", () => {
    this.CONSUME(Compact)
    this.OR([
      { ALT: () => this.CONSUME(Cancel) },
      {
        ALT: () => {
          this.OPTION(() => {
            this.OR1([
              { ALT: () => this.CONSUME(Base) },
              { ALT: () => this.CONSUME(Residual) },
            ])
          })
          this.CONSUME(Partition)
          this.OR2([
            {
              ALT: () => {
                this.CONSUME(List)
                this.SUBRULE(this.compactPartitionName)
                this.MANY(() => {
                  this.CONSUME(Comma)
                  this.SUBRULE1(this.compactPartitionName)
                })
              },
            },
            {
              ALT: () => {
                this.CONSUME(Where)
                this.SUBRULE(this.expression)
              },
            },
          ])
        },
      },
    ])
  })

  private compactPartitionName = this.RULE("compactPartitionName", () => {
    // The server unquotes the name before validation and accepts bare years.
    this.OR([
      { ALT: () => this.CONSUME(StringLiteral) },
      { ALT: () => this.CONSUME(QuotedIdentifier) },
      { ALT: () => this.CONSUME(NumberLiteral) },
    ])
  })

  private convertPartitionTarget = this.RULE("convertPartitionTarget", () => {
    // Optional LIST before TO
    this.OPTION(() => {
      this.CONSUME(List)
      this.CONSUME(StringLiteral)
      this.MANY(() => {
        this.CONSUME(Comma)
        this.CONSUME1(StringLiteral)
      })
    })
    this.CONSUME(To)
    this.OR([
      { ALT: () => this.CONSUME(Table) },
      { ALT: () => this.SUBRULE(this.identifier) }, // Parquet, NATIVE, etc.
    ])
    // Server form: TO PARQUET|NATIVE LIST '<p>' [, ...]
    // (SqlCompilerImpl.alterTableDropConvertDetachOrAttachPartition)
    this.OPTION3(() => {
      this.CONSUME1(List)
      this.CONSUME2(StringLiteral)
      this.MANY2(() => {
        this.CONSUME1(Comma)
        this.CONSUME3(StringLiteral)
      })
    })
    // Optional WHERE clause after target
    this.OPTION1(() => {
      this.CONSUME(Where)
      this.SUBRULE(this.expression)
    })
    // Optional WITH (bloom_filter_columns = '...', bloom_filter_fpp = 0.01)
    this.OPTION2(() => {
      this.CONSUME(With)
      this.CONSUME(LParen)
      this.SUBRULE(this.tableParam)
      this.MANY1(() => {
        this.CONSUME2(Comma)
        this.SUBRULE1(this.tableParam)
      })
      this.CONSUME(RParen)
    })
  })

  // ==========================================================================
  // ALTER MATERIALIZED VIEW Statement
  // ==========================================================================

  private alterMaterializedViewStatement = this.RULE(
    "alterMaterializedViewStatement",
    () => {
      this.CONSUME(Materialized)
      this.CONSUME(View)
      this.SUBRULE(this.tableName)
      this.SUBRULE(this.alterMaterializedViewAction)
    },
  )

  // WITH <code|'tag'>, '<message>' after SUSPEND WAL (materialized views)
  private suspendWalWith = this.RULE("suspendWalWith", () => {
    this.CONSUME(With)
    this.OR([
      { ALT: () => this.CONSUME(NumberLiteral) },
      { ALT: () => this.CONSUME(StringLiteral) },
    ])
    this.CONSUME(Comma)
    this.CONSUME1(StringLiteral)
  })

  private alterMaterializedViewAction = this.RULE(
    "alterMaterializedViewAction",
    () => {
      this.OR([
        {
          ALT: () => {
            this.CONSUME(Alter)
            this.CONSUME(Column)
            this.SUBRULE(this.columnRef)
            this.OR1([
              {
                ALT: () => {
                  this.CONSUME(Add)
                  this.CONSUME(Index)
                  this.SUBRULE(this.indexTypeOptions)
                },
              },
              {
                ALT: () => {
                  this.CONSUME(Drop)
                  this.CONSUME1(Index)
                },
              },
              {
                ALT: () => {
                  this.CONSUME(Symbol)
                  this.CONSUME1(Capacity)
                  this.CONSUME1(NumberLiteral)
                },
              },
            ])
          },
        },
        // SET (TTL ... | REFRESH LIMIT ... | REFRESH ... | STORAGE POLICY ...)
        {
          ALT: () => {
            this.CONSUME(Set)
            this.OR2([
              // SET TTL
              {
                ALT: () => {
                  this.CONSUME(Ttl)
                  this.OR3([
                    { ALT: () => this.CONSUME(DurationLiteral) },
                    {
                      ALT: () => {
                        this.CONSUME2(NumberLiteral)
                        this.SUBRULE1(this.timeUnit)
                      },
                    },
                  ])
                },
              },
              // SET REFRESH (LIMIT ... | [refresh] [period])
              {
                ALT: () => {
                  this.CONSUME(Refresh)
                  this.OR4([
                    // SET REFRESH LIMIT
                    {
                      ALT: () => {
                        this.CONSUME(Limit)
                        this.OR5([
                          { ALT: () => this.CONSUME1(DurationLiteral) },
                          {
                            ALT: () => {
                              this.CONSUME3(NumberLiteral)
                              this.SUBRULE2(this.timeUnit)
                            },
                          },
                        ])
                      },
                    },
                    // SET REFRESH [materializedViewRefresh] [materializedViewPeriod]
                    {
                      ALT: () => {
                        this.OPTION1(() =>
                          this.SUBRULE(this.materializedViewRefresh),
                        )
                        this.OPTION2(() =>
                          this.SUBRULE(this.materializedViewPeriod),
                        )
                      },
                    },
                  ])
                },
              },
              // SET STORAGE POLICY(...)
              { ALT: () => this.SUBRULE(this.storagePolicy) },
              // SET EXPIRE ROWS ...
              { ALT: () => this.SUBRULE(this.expireRowsClause) },
              // SET REPLICATION TO (...) | NONE (Enterprise)
              { ALT: () => this.SUBRULE(this.setReplicationClause) },
            ])
          },
        },
        // RESUME WAL [FROM TRANSACTION n]
        {
          ALT: () => {
            this.CONSUME(Resume)
            this.CONSUME(Wal)
            this.OPTION3(() => {
              this.CONSUME(From)
              this.OR7([
                { ALT: () => this.CONSUME(Transaction) },
                { ALT: () => this.CONSUME(Txn) },
              ])
              this.CONSUME4(NumberLiteral)
            })
          },
        },
        // SUSPEND WAL [WITH <code|'tag'>, '<message>'] (parseSuspendWal)
        {
          ALT: () => {
            this.CONSUME(Suspend)
            this.CONSUME1(Wal)
            this.OPTION6(() => this.SUBRULE(this.suspendWalWith))
          },
        },
        // REBASE WAL [INTO '<targetDir>']
        {
          ALT: () => {
            this.CONSUME(Rebase)
            this.CONSUME2(Wal)
            this.OPTION4(() => {
              this.CONSUME(Into)
              this.CONSUME(StringLiteral)
            })
          },
        },
        // DROP EXPIRE [ROWS]
        {
          ALT: () => {
            this.CONSUME1(Drop)
            this.CONSUME(Expire)
            this.OPTION5(() => this.CONSUME(Rows))
          },
        },
        // DROP STORAGE POLICY
        {
          ALT: () => {
            this.CONSUME(Drop)
            this.CONSUME1(Storage)
            this.CONSUME1(Policy)
          },
        },
        // ENABLE STORAGE POLICY
        {
          ALT: () => {
            this.CONSUME(Enable)
            this.CONSUME2(Storage)
            this.CONSUME2(Policy)
          },
        },
        // DISABLE STORAGE POLICY
        {
          ALT: () => {
            this.CONSUME(Disable)
            this.CONSUME3(Storage)
            this.CONSUME3(Policy)
          },
        },
      ])
    },
  )

  // ==========================================================================
  // DROP TABLE Statement
  // ==========================================================================

  private dropStatement = this.RULE("dropStatement", () => {
    this.CONSUME(Drop)
    this.OR([
      { ALT: () => this.SUBRULE(this.dropTableStatement) },
      { ALT: () => this.SUBRULE(this.dropMaterializedViewStatement) },
      { ALT: () => this.SUBRULE(this.dropLiveViewStatement) },
      { ALT: () => this.SUBRULE(this.dropViewStatement) },
      { ALT: () => this.SUBRULE(this.dropUserStatement) },
      { ALT: () => this.SUBRULE(this.dropGroupStatement) },
      { ALT: () => this.SUBRULE(this.dropServiceAccountStatement) },
      { ALT: () => this.SUBRULE(this.dropResourceGroupStatement) },
    ])
  })

  // ==========================================================================
  // Enterprise resource groups (EntSqlCompilerImpl.createResourceGroup /
  // compileAlterResourceGroup / dropResourceGroup)
  // ==========================================================================

  private createResourceGroupStatement = this.RULE(
    "createResourceGroupStatement",
    () => {
      this.CONSUME(Resource)
      this.CONSUME(Group)
      this.OPTION(() => {
        this.CONSUME(If)
        this.CONSUME(Not)
        this.CONSUME(Exists)
      })
      this.SUBRULE(this.qualifiedName)
      this.OPTION1(() => {
        this.CONSUME(With)
        this.SUBRULE(this.resourceGroupPolicy)
      })
    },
  )

  private alterResourceGroupStatement = this.RULE(
    "alterResourceGroupStatement",
    () => {
      this.CONSUME(Resource)
      this.CONSUME(Group)
      this.SUBRULE(this.qualifiedName)
      this.OR([
        {
          ALT: () => {
            this.OR1([
              { ALT: () => this.CONSUME(Set) },
              { ALT: () => this.CONSUME(Reset) },
            ])
            this.SUBRULE(this.resourceGroupPolicy)
          },
        },
        {
          ALT: () => {
            this.CONSUME(Rename)
            this.CONSUME(To)
            this.SUBRULE1(this.qualifiedName)
          },
        },
      ])
    },
  )

  private dropResourceGroupStatement = this.RULE(
    "dropResourceGroupStatement",
    () => {
      this.CONSUME(Resource)
      this.CONSUME(Group)
      this.OPTION(() => {
        this.CONSUME(If)
        this.CONSUME(Exists)
      })
      this.SUBRULE(this.qualifiedName)
    },
  )

  // ( [key [= value] {, key [= value]}] ) — values omitted for RESET
  private resourceGroupPolicy = this.RULE("resourceGroupPolicy", () => {
    this.CONSUME(LParen)
    this.MANY_SEP({
      SEP: Comma,
      DEF: () => this.SUBRULE(this.resourceGroupOption),
    })
    this.CONSUME(RParen)
  })

  private resourceGroupOption = this.RULE("resourceGroupOption", () => {
    this.OR([
      { ALT: () => this.CONSUME(MemoryLimit) },
      { ALT: () => this.CONSUME(CpuWeight) },
      { ALT: () => this.CONSUME(MaxActiveQueries) },
      { ALT: () => this.CONSUME(MaxQueuedQueries) },
      { ALT: () => this.CONSUME(QueueTimeout) },
    ])
    this.OPTION(() => {
      this.CONSUME(Equals)
      this.OPTION1(() => this.CONSUME(Minus))
      this.SUBRULE(this.memoryLimit)
    })
  })

  // SET RESOURCE GROUP g [MAPPING PRIORITY n] | UNSET RESOURCE GROUP
  // (EntSqlCompilerImpl.compilePrincipalResourceGroup; MAPPING PRIORITY is
  // server-valid only for ALTER GROUP, accepted everywhere here)
  private principalResourceGroupAction = this.RULE(
    "principalResourceGroupAction",
    () => {
      this.OR([
        {
          ALT: () => {
            this.CONSUME(Set)
            this.CONSUME(Resource)
            this.CONSUME(Group)
            this.SUBRULE(this.qualifiedName)
            this.OPTION(() => {
              this.CONSUME(Mapping)
              this.CONSUME(Priority)
              this.CONSUME(NumberLiteral)
            })
          },
        },
        {
          ALT: () => {
            this.CONSUME(Unset)
            this.CONSUME1(Resource)
            this.CONSUME1(Group)
          },
        },
      ])
    },
  )

  private dropViewStatement = this.RULE("dropViewStatement", () => {
    this.CONSUME(View)
    this.OPTION(() => {
      this.CONSUME(If)
      this.CONSUME(Exists)
    })
    this.SUBRULE(this.stringOrQualifiedName)
  })

  private dropTableStatement = this.RULE("dropTableStatement", () => {
    this.OR([
      {
        ALT: () => {
          // DROP ALL [TABLES] (SqlCompilerImpl.compileDrop)
          this.CONSUME(All)
          this.OPTION1(() => this.CONSUME(Tables))
        },
      },
      {
        ALT: () => {
          this.CONSUME(Table)
          this.OPTION(() => {
            this.CONSUME(If)
            this.CONSUME(Exists)
          })
          this.SUBRULE(this.tableName)
        },
      },
    ])
  })

  private dropMaterializedViewStatement = this.RULE(
    "dropMaterializedViewStatement",
    () => {
      this.CONSUME(Materialized)
      this.CONSUME(View)
      this.OPTION(() => {
        this.CONSUME(If)
        this.CONSUME(Exists)
      })
      this.SUBRULE(this.stringOrQualifiedName)
    },
  )

  private dropUserStatement = this.RULE("dropUserStatement", () => {
    this.CONSUME(User)
    this.OPTION(() => {
      this.CONSUME(If)
      this.CONSUME(Exists)
    })
    this.SUBRULE(this.qualifiedName)
  })

  private dropGroupStatement = this.RULE("dropGroupStatement", () => {
    this.CONSUME(Group)
    this.OPTION(() => {
      this.CONSUME(If)
      this.CONSUME(Exists)
    })
    this.SUBRULE(this.qualifiedName)
  })

  private dropServiceAccountStatement = this.RULE(
    "dropServiceAccountStatement",
    () => {
      this.CONSUME(Service)
      this.CONSUME(Account)
      this.OPTION(() => {
        this.CONSUME(If)
        this.CONSUME(Exists)
      })
      this.SUBRULE(this.qualifiedName)
    },
  )

  // ==========================================================================
  // TRUNCATE TABLE Statement
  // ==========================================================================

  private truncateTableStatement = this.RULE("truncateTableStatement", () => {
    this.CONSUME(Truncate)
    this.CONSUME(Table)
    this.OPTION(() => {
      this.CONSUME(If)
      this.CONSUME(Exists)
    })
    this.OPTION1(() => this.CONSUME(Only))
    this.SUBRULE(this.tableName)
    this.MANY(() => {
      this.CONSUME(Comma)
      this.SUBRULE1(this.tableName)
    })
    this.OPTION2(() => {
      this.CONSUME(Keep)
      this.CONSUME(Symbol)
      this.CONSUME(Maps)
    })
  })

  // ==========================================================================
  // RENAME TABLE Statement
  // ==========================================================================

  private renameTableStatement = this.RULE("renameTableStatement", () => {
    this.CONSUME(Rename)
    this.CONSUME(Table)
    this.SUBRULE(this.tableNameOrString)
    this.CONSUME(To)
    this.SUBRULE1(this.tableNameOrString)
  })

  private addUserStatement = this.RULE("addUserStatement", () => {
    this.CONSUME(Add)
    this.CONSUME(User)
    this.SUBRULE(this.qualifiedName)
    this.CONSUME(To)
    this.SUBRULE1(this.qualifiedName)
    this.MANY(() => {
      this.CONSUME(Comma)
      this.SUBRULE2(this.qualifiedName)
    })
  })

  private removeUserStatement = this.RULE("removeUserStatement", () => {
    this.CONSUME(Remove)
    this.CONSUME(User)
    this.SUBRULE(this.qualifiedName)
    this.CONSUME(From)
    this.SUBRULE1(this.qualifiedName)
    this.MANY(() => {
      this.CONSUME(Comma)
      this.SUBRULE2(this.qualifiedName)
    })
  })

  private assumeServiceAccountStatement = this.RULE(
    "assumeServiceAccountStatement",
    () => {
      this.CONSUME(Assume)
      this.CONSUME(Service)
      this.CONSUME(Account)
      this.SUBRULE(this.qualifiedName)
    },
  )

  private exitServiceAccountStatement = this.RULE(
    "exitServiceAccountStatement",
    () => {
      this.CONSUME(Exit)
      this.CONSUME(Service)
      this.CONSUME(Account)
      this.OPTION(() => this.SUBRULE(this.qualifiedName))
    },
  )

  private cancelQueryStatement = this.RULE("cancelQueryStatement", () => {
    this.CONSUME(Cancel)
    this.CONSUME(Query)
    this.OR([
      { ALT: () => this.CONSUME(NumberLiteral) },
      { ALT: () => this.CONSUME(Identifier) },
      { ALT: () => this.CONSUME(StringLiteral) },
    ])
  })

  // ==========================================================================
  // SHOW Statement
  // ==========================================================================

  // A SHOW CREATE DATABASE category: a plain word, or the `all` keyword
  // (which QuestDB accepts inside the list, meaning "everything").
  private showCreateDatabaseCategory = this.RULE(
    "showCreateDatabaseCategory",
    () => {
      this.OR([
        { ALT: () => this.CONSUME(All) },
        { ALT: () => this.SUBRULE(this.identifier) },
      ])
    },
  )

  private showStatement = this.RULE("showStatement", () => {
    this.CONSUME(Show)
    this.OR([
      { ALT: () => this.CONSUME(Tables) },
      {
        ALT: () => {
          this.CONSUME(Columns)
          this.CONSUME(From)
          this.SUBRULE(this.qualifiedName)
        },
      },
      {
        ALT: () => {
          this.CONSUME(Partitions)
          this.CONSUME1(From)
          this.SUBRULE1(this.qualifiedName)
        },
      },
      {
        ALT: () => {
          this.CONSUME(Create)
          this.OR2([
            {
              ALT: () => {
                this.CONSUME(Table)
                this.SUBRULE2(this.qualifiedName)
              },
            },
            {
              ALT: () => {
                this.CONSUME(View)
                this.SUBRULE8(this.qualifiedName)
              },
            },
            {
              ALT: () => {
                this.CONSUME(Materialized)
                this.CONSUME1(View)
                this.SUBRULE9(this.qualifiedName)
              },
            },
            // SHOW CREATE LIVE VIEW <name>
            {
              ALT: () => {
                this.CONSUME(Live)
                this.CONSUME2(View)
                this.SUBRULE(this.tableName)
              },
            },
            // SHOW CREATE DATABASE [ (INCLUDE|EXCLUDE) (ALL | (cat, ...)) ]
            {
              ALT: () => {
                this.CONSUME(Database)
                this.OPTION5(() => {
                  this.OR3([
                    { ALT: () => this.CONSUME(Include) },
                    { ALT: () => this.CONSUME(Exclude) },
                  ])
                  this.OR4([
                    { ALT: () => this.CONSUME(All) },
                    {
                      ALT: () => {
                        this.CONSUME(LParen)
                        this.SUBRULE(this.showCreateDatabaseCategory)
                        this.MANY(() => {
                          this.CONSUME(Comma)
                          this.SUBRULE1(this.showCreateDatabaseCategory)
                        })
                        this.CONSUME(RParen)
                      },
                    },
                  ])
                })
              },
            },
          ])
        },
      },
      {
        ALT: () => {
          this.CONSUME(User)
          this.OPTION(() => this.SUBRULE3(this.qualifiedName))
        },
      },
      { ALT: () => this.CONSUME(Users) },
      {
        ALT: () => {
          this.CONSUME(Groups)
          this.OPTION1(() => this.SUBRULE4(this.qualifiedName))
        },
      },
      {
        ALT: () => {
          this.CONSUME(Service)
          this.OR1([
            {
              ALT: () => {
                this.CONSUME(Account)
                this.OPTION2(() => this.SUBRULE5(this.qualifiedName))
              },
            },
            {
              ALT: () => {
                this.CONSUME(Accounts)
                this.OPTION3(() => this.SUBRULE6(this.qualifiedName))
              },
            },
          ])
        },
      },
      {
        ALT: () => {
          this.CONSUME(Permissions)
          this.OPTION4(() => this.SUBRULE7(this.qualifiedName))
        },
      },
      { ALT: () => this.CONSUME(ServerVersion) },
      // PG-compat: SHOW TRANSACTION ISOLATION LEVEL
      {
        ALT: () => {
          this.CONSUME(Transaction)
          this.CONSUME(Isolation)
          this.CONSUME(Level)
        },
      },
      // PG-compat: SHOW transaction_isolation
      { ALT: () => this.CONSUME(TransactionIsolation) },
      // PG-compat: SHOW max_identifier_length
      { ALT: () => this.CONSUME(MaxIdentifierLength) },
      // PG-compat: SHOW standard_conforming_strings
      { ALT: () => this.CONSUME(StandardConformingStrings) },
      // PG-compat: SHOW search_path
      { ALT: () => this.CONSUME(SearchPath) },
      // PG-compat: SHOW datestyle
      { ALT: () => this.CONSUME(Datestyle) },
      // PG-compat: SHOW TIME ZONE
      {
        ALT: () => {
          this.CONSUME(Time)
          this.CONSUME(Zone)
        },
      },
      // PG-compat: SHOW server_version_num
      { ALT: () => this.CONSUME(ServerVersionNum) },
      // PG-compat: SHOW default_transaction_read_only
      { ALT: () => this.CONSUME(DefaultTransactionReadOnly) },
      { ALT: () => this.CONSUME(Parameters) },
    ])
  })

  // ==========================================================================
  // EXPLAIN Statement
  // ==========================================================================

  private explainStatement = this.RULE("explainStatement", () => {
    this.CONSUME(Explain)
    this.OPTION(() => {
      this.CONSUME(LParen)
      this.CONSUME(Format)
      this.OR1([
        { ALT: () => this.CONSUME(Identifier) }, // JSON
        { ALT: () => this.CONSUME(Text) },
      ])
      this.CONSUME(RParen)
    })
    this.SUBRULE(this.statement)
  })

  // ==========================================================================
  // COPY Statement
  // ==========================================================================

  private copyStatement = this.RULE("copyStatement", () => {
    this.CONSUME(Copy)
    this.OR([
      { ALT: () => this.SUBRULE(this.copyCancel) },
      {
        GATE: this.BACKTRACK(this.copyPermissions),
        ALT: () => this.SUBRULE(this.copyPermissions),
      },
      {
        GATE: this.BACKTRACK(this.copyFrom),
        ALT: () => this.SUBRULE(this.copyFrom),
      },
      {
        GATE: this.BACKTRACK(this.copyTo),
        ALT: () => this.SUBRULE(this.copyTo),
      },
    ])
  })

  private copyCancel = this.RULE("copyCancel", () => {
    this.OR([
      { ALT: () => this.CONSUME(NumberLiteral) },
      { ALT: () => this.CONSUME(Identifier) },
      { ALT: () => this.CONSUME(StringLiteral) },
    ])
    this.CONSUME(Cancel)
  })

  // Enterprise: COPY PERMISSIONS FROM <src> TO <dst>
  private copyPermissions = this.RULE("copyPermissions", () => {
    this.CONSUME(Permissions)
    this.CONSUME(From)
    this.SUBRULE(this.identifier)
    this.CONSUME(To)
    this.SUBRULE1(this.identifier)
  })

  private copyFrom = this.RULE("copyFrom", () => {
    this.SUBRULE(this.tableName)
    this.CONSUME(From)
    this.SUBRULE(this.stringOrIdentifier)
    this.OPTION(() => this.SUBRULE(this.copyOptions))
  })

  private copyTo = this.RULE("copyTo", () => {
    this.OR([
      {
        // COPY (SELECT ...) | (t [WHERE ...]) | (fn(...)) | (t PIVOT (...))
        // — server parseCopy → parseDml
        ALT: () => {
          this.CONSUME(LParen)
          this.OR1([
            {
              GATE: () => {
                const la1 = this.LA(1).tokenType
                return la1 === Select || la1 === With || la1 === Declare
              },
              ALT: () => this.SUBRULE(this.selectStatement),
            },
            { ALT: () => this.SUBRULE(this.implicitSelectStatement) },
          ])
          this.CONSUME(RParen)
        },
      },
      { ALT: () => this.SUBRULE(this.tableName) },
    ])
    this.CONSUME(To)
    this.SUBRULE1(this.stringOrIdentifier)
    this.OPTION(() => this.SUBRULE1(this.copyOptions))
  })

  private copyOptions = this.RULE("copyOptions", () => {
    this.CONSUME(With)
    this.AT_LEAST_ONE(() => {
      this.SUBRULE(this.copyOption)
    })
  })

  private copyOption = this.RULE("copyOption", () => {
    this.OR([
      {
        ALT: () => {
          this.CONSUME(Header)
          this.SUBRULE(this.booleanLiteral)
        },
      },
      {
        ALT: () => {
          this.CONSUME(Timestamp)
          this.SUBRULE(this.stringOrIdentifier)
        },
      },
      {
        ALT: () => {
          this.CONSUME(Delimiter)
          this.SUBRULE1(this.stringOrIdentifier)
        },
      },
      {
        ALT: () => {
          this.CONSUME(Format)
          this.OR1([
            { ALT: () => this.CONSUME1(StringLiteral) }, // timestamp format string
            { ALT: () => this.SUBRULE2(this.identifier) }, // Parquet, etc.
          ])
        },
      },
      {
        ALT: () => {
          this.OR2([
            {
              ALT: () => {
                this.CONSUME(Partition)
                this.CONSUME(By)
              },
            },
            { ALT: () => this.CONSUME(PartitionBy) },
          ])
          this.OR6([
            { ALT: () => this.SUBRULE(this.partitionPeriod) },
            // expectLiteral unquotes: partition_by 'DAY'
            { ALT: () => this.CONSUME3(StringLiteral) },
          ])
        },
      },
      {
        ALT: () => {
          this.CONSUME(On)
          this.CONSUME(Error)
          this.OR3([
            { ALT: () => this.CONSUME(SkipRow) },
            { ALT: () => this.CONSUME(SkipColumn) },
            { ALT: () => this.CONSUME(Abort) },
          ])
        },
      },
      {
        ALT: () => {
          this.CONSUME(CompressionCodec)
          this.OR4([
            { ALT: () => this.CONSUME(Uncompressed) },
            { ALT: () => this.CONSUME(Snappy) },
            { ALT: () => this.CONSUME(Gzip) },
            { ALT: () => this.CONSUME(Lz4) },
            { ALT: () => this.CONSUME(Zstd) },
            { ALT: () => this.CONSUME(Lz4Raw) },
            { ALT: () => this.CONSUME(Brotli) },
            { ALT: () => this.CONSUME(Lzo) },
            { ALT: () => this.CONSUME(Default) },
            // expectLiteral unquotes: compression_codec 'zstd'
            { ALT: () => this.CONSUME2(StringLiteral) },
          ])
        },
      },
      {
        ALT: () => {
          this.CONSUME(CompressionLevel)
          this.SUBRULE(this.expression)
        },
      },
      {
        ALT: () => {
          this.CONSUME(RowGroupSize)
          this.SUBRULE1(this.expression)
        },
      },
      {
        ALT: () => {
          this.CONSUME(DataPageSize)
          this.SUBRULE2(this.expression)
        },
      },
      {
        ALT: () => {
          this.CONSUME(StatisticsEnabled)
          this.SUBRULE1(this.booleanLiteral)
        },
      },
      {
        ALT: () => {
          this.CONSUME(ParquetVersion)
          this.OR5([
            { ALT: () => this.CONSUME(NumberLiteral) },
            { ALT: () => this.SUBRULE2(this.stringOrIdentifier) },
          ])
        },
      },
      {
        ALT: () => {
          this.CONSUME(RawArrayEncoding)
          this.SUBRULE2(this.booleanLiteral)
        },
      },
      {
        ALT: () => {
          this.CONSUME(BloomFilterColumns)
          this.SUBRULE3(this.stringOrIdentifier)
        },
      },
      {
        ALT: () => {
          this.CONSUME(BloomFilterFpp)
          this.SUBRULE3(this.expression)
        },
      },
    ])
  })

  // ==========================================================================
  // CHECKPOINT & SNAPSHOT Statements
  // ==========================================================================

  private checkpointStatement = this.RULE("checkpointStatement", () => {
    this.CONSUME(Checkpoint)
    this.OR([
      { ALT: () => this.CONSUME(Create) },
      { ALT: () => this.CONSUME(Release) },
    ])
  })

  private snapshotStatement = this.RULE("snapshotStatement", () => {
    this.CONSUME(Snapshot)
    this.OR([
      { ALT: () => this.CONSUME(Prepare) },
      { ALT: () => this.CONSUME(Complete) },
    ])
  })

  // ==========================================================================
  // BACKUP Statement
  // ==========================================================================

  // BACKUP DATABASE [TO default] | BACKUP TABLE t [, t ...] [TO location] |
  // BACKUP FORGET INSTANCE 'name' [FROM location] | BACKUP ABORT (Enterprise
  // EntSqlCompilerImpl.compileBackup)
  private backupStatement = this.RULE("backupStatement", () => {
    this.CONSUME(Backup)
    this.OR([
      {
        ALT: () => {
          this.CONSUME(Database)
          this.OPTION(() => {
            this.CONSUME(To)
            this.CONSUME(Default)
          })
        },
      },
      {
        ALT: () => {
          this.CONSUME(Table)
          this.SUBRULE(this.tableName)
          this.MANY(() => {
            this.CONSUME(Comma)
            this.SUBRULE1(this.tableName)
          })
          this.OPTION1(() => {
            this.CONSUME1(To)
            this.SUBRULE(this.stringOrIdentifier)
          })
        },
      },
      {
        ALT: () => {
          this.CONSUME(Forget)
          this.CONSUME(Instance)
          this.CONSUME(StringLiteral)
          this.OPTION2(() => {
            this.CONSUME(From)
            this.SUBRULE1(this.stringOrIdentifier)
          })
        },
      },
      { ALT: () => this.CONSUME(Abort) },
    ])
  })

  // RESTORE TABLE { t | 'name~id' } FROM location [AT { TXN n | 'timestamp' }]
  //   AS newTable [REPLICATE TO ...] [OWNED BY owner], the last two in either
  //   order (Enterprise EntSqlCompilerImpl.compileRestore)
  private restoreTableStatement = this.RULE("restoreTableStatement", () => {
    this.CONSUME(Restore)
    this.CONSUME(Table)
    this.SUBRULE(this.tableNameOrString)
    this.CONSUME(From)
    this.SUBRULE(this.stringOrIdentifier)
    this.OPTION(() => {
      this.CONSUME(At)
      this.OR([
        {
          ALT: () => {
            this.CONSUME(Txn)
            this.CONSUME(NumberLiteral)
          },
        },
        { ALT: () => this.CONSUME(StringLiteral) },
      ])
    })
    this.CONSUME(As)
    this.SUBRULE(this.stringOrQualifiedName)
    this.SUBRULE(this.optionalReplicateTo)
    this.OPTION1(() => {
      this.CONSUME(Owned)
      this.CONSUME(By)
      this.SUBRULE1(this.stringOrIdentifier)
    })
    this.SUBRULE1(this.optionalReplicateTo)
  })

  // RESUME REMOTE FROM [source] TABLE 'sourceTable'
  //   [AT 'timestamp' | FROM LATEST | FROM BACKUP], an ALTER TABLE action on a
  // remote table (Enterprise EntSqlCompilerImpl.compileAlterTableResumeRemote).
  // Without a source the remote table keeps its current one.
  private resumeRemoteAction = this.RULE("resumeRemoteAction", () => {
    this.CONSUME(Resume)
    this.CONSUME(Remote)
    this.CONSUME(From)
    this.OPTION(() => this.SUBRULE(this.stringOrIdentifier))
    this.CONSUME(Table)
    this.CONSUME(StringLiteral)
    this.OPTION1(() => {
      this.OR([
        {
          ALT: () => {
            this.CONSUME(At)
            this.CONSUME1(StringLiteral)
          },
        },
        {
          ALT: () => {
            this.CONSUME1(From)
            this.OR1([
              { ALT: () => this.CONSUME(Latest) },
              { ALT: () => this.CONSUME(Backup) },
            ])
          },
        },
      ])
    })
  })

  // SWITCH ROLE TO { PRIMARY | REPLICA } [ TIMEOUT <ms> ]
  // SWITCH STATUS
  // SWITCH COLD STORAGE ROLE TO { MANAGER [ FORCE ] | REFRESHER } [ TIMEOUT <ms> ]
  // SWITCH COLD STORAGE STATUS
  private switchStatement = this.RULE("switchStatement", () => {
    this.CONSUME(Switch)
    this.OR([
      {
        ALT: () => {
          this.CONSUME(Role)
          this.CONSUME(To)
          this.OR1([
            { ALT: () => this.CONSUME(Primary) },
            { ALT: () => this.CONSUME(Replica) },
          ])
          this.OPTION(() => {
            this.CONSUME(Timeout)
            this.CONSUME(NumberLiteral)
          })
        },
      },
      { ALT: () => this.CONSUME(Status) },
      {
        ALT: () => {
          this.CONSUME(Cold)
          this.CONSUME(Storage)
          this.OR2([
            { ALT: () => this.CONSUME1(Status) },
            {
              ALT: () => {
                this.CONSUME1(Role)
                this.CONSUME1(To)
                this.OR3([
                  {
                    ALT: () => {
                      this.CONSUME(Manager)
                      this.OPTION1(() => this.CONSUME(Force))
                      this.OPTION2(() => {
                        this.CONSUME1(Timeout)
                        this.CONSUME1(NumberLiteral)
                      })
                    },
                  },
                  {
                    ALT: () => {
                      this.CONSUME(Refresher)
                      this.OPTION3(() => {
                        this.CONSUME2(Timeout)
                        this.CONSUME2(NumberLiteral)
                      })
                    },
                  },
                ])
              },
            },
          ])
        },
      },
    ])
  })

  // ==========================================================================
  // COMPILE VIEW Statement
  // ==========================================================================

  private compileViewStatement = this.RULE("compileViewStatement", () => {
    this.CONSUME(Compile)
    this.CONSUME(View)
    this.SUBRULE(this.tableName)
  })

  // ==========================================================================
  // GRANT / REVOKE Statements
  // ==========================================================================

  private grantStatement = this.RULE("grantStatement", () => {
    this.CONSUME(Grant)
    this.SUBRULE(this.permissionList)
    this.OPTION(() => {
      this.CONSUME(On)
      this.OR([
        {
          ALT: () => {
            this.CONSUME(All)
            this.CONSUME(Tables)
          },
        },
        {
          ALT: () => {
            this.SUBRULE(this.grantTableTarget)
            this.MANY(() => {
              this.CONSUME(Comma)
              this.SUBRULE1(this.grantTableTarget)
            })
          },
        },
      ])
    })
    this.CONSUME(To)
    this.SUBRULE(this.qualifiedName)
    // WITH GRANT OPTION / WITH VERIFICATION in either order
    // (PermissionParser.parse)
    this.MANY1(() => {
      this.CONSUME(With)
      this.OR1([
        {
          ALT: () => {
            this.CONSUME1(Grant)
            this.CONSUME(Option)
          },
        },
        { ALT: () => this.CONSUME(Verification) },
      ])
    })
  })

  private revokeStatement = this.RULE("revokeStatement", () => {
    this.CONSUME(Revoke)
    this.SUBRULE(this.permissionList)
    this.OPTION(() => {
      this.CONSUME(On)
      this.OR([
        {
          ALT: () => {
            this.CONSUME(All)
            this.CONSUME(Tables)
          },
        },
        {
          ALT: () => {
            this.SUBRULE(this.grantTableTarget)
            this.MANY(() => {
              this.CONSUME(Comma)
              this.SUBRULE1(this.grantTableTarget)
            })
          },
        },
      ])
    })
    this.CONSUME(From)
    this.SUBRULE(this.qualifiedName)
    this.OPTION1(() => {
      this.CONSUME(With)
      this.CONSUME(Verification)
    })
  })

  private permissionList = this.RULE("permissionList", () => {
    this.SUBRULE(this.permissionToken)
    this.MANY(() => {
      this.CONSUME(Comma)
      this.SUBRULE1(this.permissionToken)
    })
  })

  private permissionToken = this.RULE("permissionToken", () => {
    // First word (required) — includes both reserved and non-reserved keywords
    this.OR([
      { ALT: () => this.SUBRULE(this.identifier) },
      // Reserved keywords that are valid permission names but NOT in identifier rule
      { ALT: () => this.CONSUME(Select) },
      { ALT: () => this.CONSUME(Insert) },
      { ALT: () => this.CONSUME(Update) },
      { ALT: () => this.CONSUME(Create) },
      { ALT: () => this.CONSUME(Drop) },
      { ALT: () => this.CONSUME(Alter) },
      { ALT: () => this.CONSUME(All) },
      { ALT: () => this.CONSUME(Grant) },
      { ALT: () => this.CONSUME(Revoke) },
      { ALT: () => this.CONSUME(Truncate) },
      { ALT: () => this.CONSUME(Copy) },
      { ALT: () => this.CONSUME(Show) },
      { ALT: () => this.CONSUME(Vacuum) },
      { ALT: () => this.CONSUME(Lock) },
      { ALT: () => this.CONSUME(Set) },
      { ALT: () => this.CONSUME(Rename) },
    ])
    // Optional second word (for compound permissions like CREATE TABLE, ALTER MATERIALIZED VIEW)
    this.OPTION(() => {
      this.OR1([
        {
          ALT: () => {
            this.CONSUME(Materialized)
            this.CONSUME1(View)
          },
        },
        {
          ALT: () => {
            this.CONSUME(Service)
            this.CONSUME(Account)
          },
        },
        // Reserved keywords that are NOT in the identifier rule
        { ALT: () => this.CONSUME(Table) },
        { ALT: () => this.CONSUME(Group) },
        // CANCEL ANY COPY
        { ALT: () => this.CONSUME(Any) },
        // Any other keyword/identifier as second word (VIEW, USER, INDEX, COLUMN,
        // DATABASE ADMIN, etc.)
        { ALT: () => this.SUBRULE1(this.identifier) },
      ])
      // Optional third word for 3-word permissions, e.g. SET TABLE FORMAT,
      // SET STORAGE POLICY, SET TABLE TYPE, REMOVE STORAGE POLICY.
      // SET REFRESH LIMIT / SET MEMORY LIMIT end in reserved LIMIT.
      this.OPTION1(() => {
        this.OR3([
          { ALT: () => this.SUBRULE2(this.identifier) },
          { ALT: () => this.CONSUME(Limit) },
        ])
      })
      // Trailing "TO PARQUET|NATIVE" for the CONVERT PARTITION TO {PARQUET|NATIVE}
      // permission names, whose phrase embeds the TO that normally delimits
      // GRANT … TO / REVOKE … FROM. Gated so an ordinary "… TO <grantee>" is
      // left untouched.
      this.OPTION2({
        GATE: () =>
          this.LA(1).tokenType === To &&
          (this.LA(2).tokenType === Parquet || this.LA(2).tokenType === Native),
        DEF: () => {
          this.CONSUME(To)
          this.OR2([
            { ALT: () => this.CONSUME(Parquet) },
            { ALT: () => this.CONSUME(Native) },
          ])
        },
      })
    })
  })

  private grantTableTarget = this.RULE("grantTableTarget", () => {
    this.SUBRULE(this.tableName)
    this.OPTION(() => {
      this.CONSUME(LParen)
      this.OR([
        {
          // (*) or (* EXCLUDE(c1, c2, ...))
          ALT: () => {
            this.CONSUME(Star)
            this.OPTION1(() => {
              this.CONSUME(Exclude)
              this.CONSUME1(LParen)
              this.SUBRULE(this.identifier)
              this.MANY(() => {
                this.CONSUME(Comma)
                this.SUBRULE1(this.identifier)
              })
              this.CONSUME1(RParen)
            })
          },
        },
        {
          // (col1, col2, ...)
          ALT: () => {
            this.SUBRULE2(this.identifier)
            this.MANY1(() => {
              this.CONSUME1(Comma)
              this.SUBRULE3(this.identifier)
            })
          },
        },
      ])
      this.CONSUME(RParen)
    })
  })

  private grantAssumeServiceAccountStatement = this.RULE(
    "grantAssumeServiceAccountStatement",
    () => {
      this.CONSUME(Grant)
      this.CONSUME(Assume)
      this.CONSUME(Service)
      this.CONSUME(Account)
      this.SUBRULE(this.qualifiedName)
      this.CONSUME(To)
      this.SUBRULE1(this.qualifiedName)
      this.MANY(() => {
        this.CONSUME(Comma)
        this.SUBRULE2(this.qualifiedName)
      })
      this.OPTION(() => {
        this.CONSUME(With)
        this.CONSUME1(Grant)
        this.CONSUME(Option)
      })
    },
  )

  private revokeAssumeServiceAccountStatement = this.RULE(
    "revokeAssumeServiceAccountStatement",
    () => {
      this.CONSUME(Revoke)
      this.CONSUME(Assume)
      this.CONSUME(Service)
      this.CONSUME(Account)
      this.SUBRULE(this.qualifiedName)
      this.CONSUME(From)
      this.SUBRULE1(this.qualifiedName)
      this.MANY(() => {
        this.CONSUME(Comma)
        this.SUBRULE2(this.qualifiedName)
      })
    },
  )

  // ==========================================================================
  // VACUUM / RESUME WAL / SET TYPE / REINDEX
  // ==========================================================================

  private vacuumTableStatement = this.RULE("vacuumTableStatement", () => {
    this.CONSUME(Vacuum)
    // VACUUM PARTITIONS is the legacy spelling (SqlCompilerImpl.compileVacuum)
    this.OR([
      { ALT: () => this.CONSUME(Table) },
      { ALT: () => this.CONSUME(Partitions) },
    ])
    this.SUBRULE(this.tableName)
  })

  private resumeWalStatement = this.RULE("resumeWalStatement", () => {
    this.CONSUME(Resume)
    this.CONSUME(Wal)
    this.OPTION(() => {
      this.CONSUME(From)
      this.OR([
        { ALT: () => this.CONSUME(Transaction) },
        { ALT: () => this.CONSUME(Txn) },
      ])
      this.OR1([
        { ALT: () => this.CONSUME(NumberLiteral) },
        { ALT: () => this.CONSUME(Identifier) },
      ])
    })
  })

  private setTypeStatement = this.RULE("setTypeStatement", () => {
    this.CONSUME(Set)
    this.CONSUME(Type)
    this.OPTION(() => this.CONSUME(Bypass))
    this.CONSUME(Wal)
  })

  // PG compatibility no-ops (SqlCompilerImpl.compileSet / compileBegin /
  // compileCommit / compileRollback / compileDeallocate / compileNoOp).
  // SET [SESSION | LOCAL] name {= | TO} value [, ...] or any other tokens up
  // to `;` (SET TIME ZONE 'UTC'); accepted loosely as a run of plain tokens.
  private setStatement = this.RULE("setStatement", () => {
    this.CONSUME(Set)
    this.AT_LEAST_ONE(() => {
      this.OR([
        { ALT: () => this.SUBRULE(this.identifier) },
        { ALT: () => this.CONSUME(NumberLiteral) },
        { ALT: () => this.CONSUME(LongLiteral) },
        { ALT: () => this.CONSUME(FloatLiteral) },
        { ALT: () => this.CONSUME(DecimalLiteral) },
        { ALT: () => this.CONSUME(DurationLiteral) },
        { ALT: () => this.CONSUME(Equals) },
        { ALT: () => this.CONSUME(To) },
        { ALT: () => this.CONSUME(Comma) },
        { ALT: () => this.CONSUME(Minus) },
        { ALT: () => this.CONSUME(Plus) },
        { ALT: () => this.CONSUME(Dot) },
        { ALT: () => this.CONSUME(On) },
        { ALT: () => this.CONSUME(As) },
        { ALT: () => this.CONSUME(All) },
        { ALT: () => this.CONSUME(True) },
        { ALT: () => this.CONSUME(False) },
        { ALT: () => this.CONSUME(Null) },
      ])
    })
  })

  // BEGIN | COMMIT | ROLLBACK [TRANSACTION]
  private transactionStatement = this.RULE("transactionStatement", () => {
    this.OR([
      { ALT: () => this.CONSUME(Begin) },
      { ALT: () => this.CONSUME(Commit) },
      { ALT: () => this.CONSUME(Rollback) },
    ])
    this.OPTION(() => this.CONSUME(Transaction))
  })

  private deallocateStatement = this.RULE("deallocateStatement", () => {
    this.CONSUME(Deallocate)
    this.SUBRULE(this.identifier)
  })

  // DISCARD | CLOSE | UNLISTEN | RESET <one token>, e.g. ALL, *, a name
  private pgNoOpStatement = this.RULE("pgNoOpStatement", () => {
    this.OR([
      { ALT: () => this.CONSUME(Discard) },
      { ALT: () => this.CONSUME(Close) },
      { ALT: () => this.CONSUME(Unlisten) },
      { ALT: () => this.CONSUME(Reset) },
    ])
    this.OR1([
      { ALT: () => this.CONSUME(All) },
      { ALT: () => this.CONSUME(Star) },
      { ALT: () => this.SUBRULE(this.identifier) },
    ])
  })

  private reindexTableStatement = this.RULE("reindexTableStatement", () => {
    this.CONSUME(Reindex)
    this.CONSUME(Table)
    this.SUBRULE(this.tableName)
    this.OPTION(() => {
      this.CONSUME(Column)
      this.SUBRULE(this.identifier)
      this.MANY(() => {
        this.CONSUME(Comma)
        this.SUBRULE1(this.identifier)
      })
    })
    this.OPTION1(() => {
      this.CONSUME(Partition)
      this.SUBRULE(this.stringOrIdentifier)
      this.MANY1(() => {
        this.CONSUME1(Comma)
        this.SUBRULE1(this.stringOrIdentifier)
      })
    })
    this.OPTION2(() => {
      this.CONSUME(Lock)
      this.CONSUME(Exclusive)
    })
  })

  // ==========================================================================
  // REFRESH MATERIALIZED VIEW Statement
  // ==========================================================================

  private refreshMaterializedViewStatement = this.RULE(
    "refreshMaterializedViewStatement",
    () => {
      this.CONSUME(Refresh)
      this.CONSUME(Materialized)
      this.CONSUME(View)
      this.SUBRULE(this.tableName)
      this.OPTION(() => {
        this.OR([
          { ALT: () => this.CONSUME(Full) },
          { ALT: () => this.CONSUME(Incremental) },
          { ALT: () => this.CONSUME(Stats) },
          {
            ALT: () => {
              this.CONSUME(Range)
              this.CONSUME(From)
              this.SUBRULE(this.stringOrIdentifier)
              this.CONSUME(To)
              this.SUBRULE1(this.stringOrIdentifier)
            },
          },
        ])
      })
    },
  )

  // ==========================================================================
  // PIVOT Statement
  // ==========================================================================

  private pivotStatement = this.RULE("pivotStatement", () => {
    this.OR([
      {
        ALT: () => {
          this.CONSUME1(LParen)
          this.SUBRULE(this.selectStatement)
          this.CONSUME1(RParen)
        },
      },
      { ALT: () => this.SUBRULE(this.tableName) },
    ])
    this.OPTION(() => this.SUBRULE(this.whereClause))
    this.CONSUME(Pivot)
    this.CONSUME(LParen)
    this.SUBRULE(this.pivotBody)
    this.CONSUME2(RParen)
    this.OPTION2({
      GATE: () => this.pivotAliasAllowed(),
      DEF: () => {
        this.OPTION3(() => this.CONSUME(As))
        this.SUBRULE6(this.identifier)
      },
    })
    this.OPTION4(() => this.SUBRULE(this.orderByClause))
    this.OPTION5(() => this.SUBRULE(this.limitClause))
  })

  // Shared pivot body: aggregations, FOR clauses, optional GROUP BY
  // Used by both pivotStatement and the PIVOT clause in simpleSelect
  private pivotBody = this.RULE("pivotBody", () => {
    this.SUBRULE(this.pivotAggregation)
    this.MANY(() => {
      this.CONSUME(Comma)
      this.SUBRULE1(this.pivotAggregation)
    })
    // First FOR clause (FOR keyword required to disambiguate from aggregation alias)
    this.CONSUME(For)
    this.SUBRULE(this.pivotForClause)
    // Additional FOR clauses (FOR keyword optional per QuestDB syntax)
    this.MANY1({
      GATE: () =>
        !(this.LA(1).tokenType === Group && this.LA(2).tokenType === By),
      DEF: () => {
        this.OPTION1(() => this.CONSUME1(For))
        this.SUBRULE1(this.pivotForClause)
      },
    })
    this.OPTION(() => {
      this.CONSUME(Group)
      this.CONSUME(By)
      this.SUBRULE4(this.expression)
      this.MANY2(() => {
        this.CONSUME2(Comma)
        this.SUBRULE5(this.expression)
      })
    })
  })

  private pivotAggregation = this.RULE("pivotAggregation", () => {
    this.SUBRULE(this.expression)
    this.OPTION({
      GATE: () => this.LA(1).tokenType !== For,
      DEF: () => {
        this.OPTION1(() => this.CONSUME(As))
        this.SUBRULE(this.identifier)
      },
    })
  })

  private pivotForClause = this.RULE("pivotForClause", () => {
    // FOR keyword is consumed by pivotBody (required on first, optional on subsequent)
    // FOR <expr>: the server stops the expression at its top-level IN
    // (setStopOnTopINOperator). bitOrExpression is the expression level just
    // below IN/BETWEEN/comparisons, so `FOR year(ts) IN`, `FOR year - 2000 IN`
    // and `FOR (SELECT 'NL')::VARCHAR IN` parse without a GATE (content
    // assist ignores GATEs and would explore `year IN (...)` as an operator).
    this.SUBRULE(this.bitOrExpression)
    this.CONSUME(In)
    this.CONSUME(LParen)
    this.OR([
      {
        ALT: () => {
          this.SUBRULE1(this.pivotInValue)
          this.MANY(() => {
            this.CONSUME(Comma)
            this.SUBRULE2(this.pivotInValue)
          })
        },
      },
      { ALT: () => this.SUBRULE(this.selectStatement) },
    ])
    this.CONSUME(RParen)
  })

  // A single value inside PIVOT FOR ... IN (...), optionally aliased:
  //   'BTC-USD' AS bitcoin
  private pivotInValue = this.RULE("pivotInValue", () => {
    this.SUBRULE(this.expression)
    // alias with or without AS: `2000 AS y2000`, `2000 y2000`
    this.OPTION(() => {
      this.OPTION1(() => this.CONSUME(As))
      this.SUBRULE(this.identifier)
    })
  })

  // ==========================================================================
  // Expressions
  // ==========================================================================

  private expression = this.RULE("expression", () => {
    this.SUBRULE(this.orExpression)
  })

  // Precedence 16: OR
  private orExpression = this.RULE("orExpression", () => {
    this.SUBRULE(this.andExpression)
    this.MANY(() => {
      this.CONSUME(Or)
      this.SUBRULE1(this.andExpression)
    })
  })

  // Precedence 15: AND
  private andExpression = this.RULE("andExpression", () => {
    this.SUBRULE(this.notExpression)
    this.MANY(() => {
      this.CONSUME(And)
      this.SUBRULE1(this.notExpression)
    })
  })

  // Precedence 14: NOT (prefix)
  private notExpression = this.RULE("notExpression", () => {
    // NOT may be stacked: `NOT NOT x`
    this.MANY(() => this.CONSUME(Not))
    this.SUBRULE(this.equalityExpression)
  })

  // Precedence 13: =, !=, <>, ~, !~, LIKE, ILIKE
  // Comparisons chain left-associatively (`a = 1 = true`), and the right
  // operand may be a NOT expression (`x = NOT y`), as in ExpressionParser.
  private equalityExpression = this.RULE("equalityExpression", () => {
    this.SUBRULE(this.relationalExpression)
    this.MANY(() => {
      this.OR([
        { ALT: () => this.CONSUME(Equals) },
        {
          // `<> ALL (...)` / `!= ALL (...)`: the server rewrites the operator
          // to the <>all function; no other operator takes ALL.
          ALT: () => {
            this.CONSUME(NotEquals)
            this.OPTION1(() => this.CONSUME(All))
          },
        },
        { ALT: () => this.CONSUME(Like) },
        { ALT: () => this.CONSUME(Ilike) },
        { ALT: () => this.CONSUME(RegexMatch) },
        { ALT: () => this.CONSUME(RegexNotMatch) },
        { ALT: () => this.CONSUME(RegexNotEquals) },
      ])
      this.OR1([
        {
          ALT: () => {
            this.CONSUME(Not)
            this.SUBRULE(this.notExpression, { LABEL: "notOperand" })
          },
        },
        { ALT: () => this.SUBRULE1(this.relationalExpression) },
      ])
    })
  })

  // Precedence 12: <, <=, >, >=, IS [NOT] NULL|TRUE|FALSE
  private relationalExpression = this.RULE("relationalExpression", () => {
    this.SUBRULE(this.setExpression)
    this.MANY(() => {
      this.OR([
        {
          ALT: () => {
            this.OR1([
              { ALT: () => this.CONSUME(LessThan) },
              { ALT: () => this.CONSUME(LessThanOrEqual) },
              { ALT: () => this.CONSUME(GreaterThan) },
              { ALT: () => this.CONSUME(GreaterThanOrEqual) },
            ])
            this.SUBRULE1(this.setExpression)
          },
        },
        {
          ALT: () => {
            this.CONSUME(Is)
            this.OPTION1(() => this.CONSUME(Not))
            this.OR2([
              { ALT: () => this.CONSUME(Null) },
              { ALT: () => this.CONSUME(True) },
              { ALT: () => this.CONSUME(False) },
            ])
          },
        },
      ])
    })
  })

  // Precedence 11: [NOT] IN, [NOT] BETWEEN, [NOT] LIKE, [NOT] ILIKE, [NOT] WITHIN
  private setExpression = this.RULE("setExpression", () => {
    this.SUBRULE(this.bitOrExpression)
    this.OPTION({
      // An EXPIRE ROWS WHEN predicate ends before `IN VOLUME` (the mat view
      // volume clause), so `IN` there is not the IN operator.
      GATE: () =>
        !(
          this.inExpireRowsPredicate &&
          this.LA(1).tokenType === In &&
          this.LA(2).tokenType === Volume
        ),
      DEF: () => {
        this.OR([
          {
            ALT: () => {
              this.OPTION1(() => this.CONSUME(Not))
              this.CONSUME(In)
              this.OR1([
                {
                  GATE: () => this.LA(1).tokenType === LParen,
                  ALT: () => {
                    this.CONSUME(LParen)
                    this.SUBRULE2(this.expression)
                    this.MANY(() => {
                      this.CONSUME(Comma)
                      this.SUBRULE3(this.expression)
                    })
                    this.CONSUME(RParen)
                  },
                },
                {
                  ALT: () => {
                    this.SUBRULE3(this.bitOrExpression, { LABEL: "inValue" })
                  },
                },
              ])
            },
          },
          {
            ALT: () => {
              this.OPTION2(() => this.CONSUME1(Not))
              this.CONSUME(Between)
              this.SUBRULE1(this.bitOrExpression, { LABEL: "betweenLow" })
              this.CONSUME(And)
              this.SUBRULE2(this.bitOrExpression, { LABEL: "betweenHigh" })
            },
          },
          {
            ALT: () => {
              this.OPTION3(() => this.CONSUME3(Not))
              this.CONSUME(Within)
              this.CONSUME1(LParen)
              this.SUBRULE5(this.expression)
              this.MANY1(() => {
                this.CONSUME1(Comma)
                this.SUBRULE6(this.expression)
              })
              this.CONSUME1(RParen)
            },
          },
          {
            ALT: () => {
              this.CONSUME2(Not)
              this.OR2([
                { ALT: () => this.CONSUME(Like) },
                { ALT: () => this.CONSUME(Ilike) },
              ])
              this.SUBRULE4(this.bitOrExpression, { LABEL: "notLikeRight" })
            },
          },
        ])
      },
    })
  })

  // Precedence 10: | (bitwise OR)
  private bitOrExpression = this.RULE("bitOrExpression", () => {
    this.SUBRULE(this.bitXorExpression)
    this.MANY(() => {
      this.CONSUME(BitOr)
      this.SUBRULE1(this.bitXorExpression)
    })
  })

  // Precedence 9: ^ (bitwise XOR)
  private bitXorExpression = this.RULE("bitXorExpression", () => {
    this.SUBRULE(this.bitAndExpression)
    this.MANY(() => {
      this.CONSUME(BitXor)
      this.SUBRULE1(this.bitAndExpression)
    })
  })

  // Precedence 8: & (bitwise AND)
  private bitAndExpression = this.RULE("bitAndExpression", () => {
    this.SUBRULE(this.concatExpression)
    this.MANY(() => {
      this.CONSUME(BitAnd)
      this.SUBRULE1(this.concatExpression)
    })
  })

  // Precedence 7: || (string concatenation)
  private concatExpression = this.RULE("concatExpression", () => {
    this.SUBRULE(this.ipv4ContainmentExpression)
    this.MANY(() => {
      this.CONSUME(Concat)
      this.SUBRULE1(this.ipv4ContainmentExpression)
    })
  })

  // Precedence 6: <<, <<=, >>, >>= (IPv4 containment)
  private ipv4ContainmentExpression = this.RULE(
    "ipv4ContainmentExpression",
    () => {
      this.SUBRULE(this.additiveExpression)
      this.OPTION(() => {
        this.OR([
          { ALT: () => this.CONSUME(IPv4ContainedByOrEqual) },
          { ALT: () => this.CONSUME(IPv4ContainedBy) },
          { ALT: () => this.CONSUME(IPv4ContainsOrEqual) },
          { ALT: () => this.CONSUME(IPv4Contains) },
        ])
        this.SUBRULE1(this.additiveExpression)
      })
    },
  )

  // Precedence 5: +, -
  private additiveExpression = this.RULE("additiveExpression", () => {
    this.SUBRULE(this.multiplicativeExpression)
    this.MANY(() => {
      this.OR([
        { ALT: () => this.CONSUME(Plus) },
        { ALT: () => this.CONSUME(Minus) },
      ])
      this.SUBRULE1(this.multiplicativeExpression)
    })
  })

  // Precedence 4: *, /, %
  private multiplicativeExpression = this.RULE(
    "multiplicativeExpression",
    () => {
      this.SUBRULE(this.unaryExpression)
      this.MANY(() => {
        this.OR([
          { ALT: () => this.CONSUME(Star) },
          { ALT: () => this.CONSUME(Divide) },
          { ALT: () => this.CONSUME(Modulo) },
        ])
        this.SUBRULE1(this.unaryExpression)
      })
    },
  )

  // Precedence 3: unary -, unary ~ (bitwise complement)
  private unaryExpression = this.RULE("unaryExpression", () => {
    // Prefix operators may be stacked: `- -a`, `~-a`
    this.MANY(() => {
      this.OR([
        { ALT: () => this.CONSUME(Minus) },
        { ALT: () => this.CONSUME(RegexMatch) }, // ~ used as unary bitwise complement
      ])
    })
    this.SUBRULE(this.typeCastExpression)
  })

  // Precedence 2: :: (inline type cast), [] (array subscript)
  private typeCastExpression = this.RULE("typeCastExpression", () => {
    this.SUBRULE(this.primaryExpression)
    // Member access on a parenthesised value: `(x).a`, `(f()).col`
    // (ExpressionParser DOT dereference after `)`).
    this.MANY3({
      GATE: () => this.LA(0).tokenType === RParen,
      DEF: () => {
        this.CONSUME(Dot)
        this.SUBRULE(this.identifier, { LABEL: "member" })
      },
    })
    // Postfix array subscript: expr[i], expr[i:j], expr[i, j]
    this.MANY(() => {
      this.CONSUME(LBracket)
      this.SUBRULE(this.arraySubscript)
      this.MANY1(() => {
        this.CONSUME(Comma)
        this.SUBRULE1(this.arraySubscript)
      })
      this.CONSUME(RBracket)
    })
    this.MANY2(() => {
      this.CONSUME(DoubleColon)
      this.SUBRULE(this.castDataType)
    })
    // <expr> AT TIME ZONE '<tz>' (ExpressionParser: AT after a completed
    // operand, rewritten to to_timezone(expr, tz); the zone must be a
    // string constant). Not repeated: the server does not chain it. The
    // gate keeps `at` usable as an alias (`SELECT ts at FROM t`).
    this.OPTION({
      GATE: () => this.LA(2).tokenType === Time,
      DEF: () => {
        this.CONSUME(At)
        this.CONSUME(Time)
        this.CONSUME(Zone)
        this.OR([
          { ALT: () => this.CONSUME(StringLiteral) },
          { ALT: () => this.CONSUME(EscapeStringLiteral) },
        ])
      },
    })
  })

  // Array subscript element: expr, expr:expr (slice), expr: (open-ended), :expr (open-ended)
  private arraySubscript = this.RULE("arraySubscript", () => {
    this.OR([
      {
        // :expr — open-ended start (no expression before colon)
        GATE: () => this.LA(1).tokenType === Colon,
        ALT: () => {
          this.CONSUME(Colon)
          this.OPTION(() => this.SUBRULE(this.expression))
        },
      },
      {
        ALT: () => {
          this.SUBRULE1(this.expression)
          this.OPTION1(() => {
            this.CONSUME1(Colon)
            // Optional end expression: expr: (open-ended end) or expr:expr (full slice)
            this.OPTION2(() => this.SUBRULE2(this.expression))
          })
        },
      },
    ])
  })

  // double precision '1' (ExpressionParser skips PRECISION after DOUBLE)
  private isDoublePrecisionLiteral(): boolean {
    const t3 = this.LA(3).tokenType
    return (
      this.LA(1).tokenType === Double &&
      this.LA(2).tokenType === Precision &&
      (t3 === StringLiteral || t3 === EscapeStringLiteral)
    )
  }

  private isTimestampWithTimeZoneLiteral(): boolean {
    const t1 = this.LA(1).tokenType
    const t5 = this.LA(5).tokenType
    return (
      (t1 === Timestamp || t1 === TimestampNs) &&
      this.LA(2).tokenType === With &&
      this.LA(3).tokenType === Time &&
      this.LA(4).tokenType === Zone &&
      (t5 === StringLiteral || t5 === EscapeStringLiteral)
    )
  }

  private primaryExpression = this.RULE("primaryExpression", () => {
    this.OR([
      { ALT: () => this.SUBRULE(this.castExpression) },
      { ALT: () => this.SUBRULE(this.caseExpression) },
      {
        // timestamp [with time zone] '...' — the WITH TIME ZONE form cannot
        // live in identifierExpression's typed-literal option, because then
        // autocomplete would offer WITH after every column reference.
        GATE: () => this.isTimestampWithTimeZoneLiteral(),
        ALT: () => this.SUBRULE(this.timestampWithTimeZoneLiteral),
      },
      {
        // ARRAY[...] literal — must come before functionCall/columnRef
        // since ARRAY is a non-reserved keyword (usable as a name)
        GATE: () =>
          this.LA(1).tokenType === ArrayType &&
          this.LA(2).tokenType === LBracket,
        ALT: () => this.SUBRULE(this.arrayLiteral),
      },
      {
        // Left() and Right() — keywords that are valid function names
        // but not general identifiers (they conflict with LEFT/RIGHT JOIN).
        GATE: () => {
          const t = this.LA(1).tokenType
          return (t === Left || t === Right) && this.LA(2).tokenType === LParen
        },
        ALT: () => this.SUBRULE(this.functionCall),
      },
      { ALT: () => this.SUBRULE(this.literal) },
      {
        ALT: () => this.CONSUME(VariableReference),
      },
      // Bind variable: $1 or :name
      { ALT: () => this.CONSUME(BindVariable) },
      {
        GATE: () => !this.isDoublePrecisionLiteral(),
        ALT: () => this.SUBRULE(this.identifierExpression),
      },
      {
        // double precision '...' — like the WITH TIME ZONE form, kept out of
        // identifierExpression so PRECISION is not offered after every column.
        // Listed after identifierExpression (whose GATE yields to it): content
        // assist prunes later alternatives once an earlier one completes, so
        // `SELECT double precision ` keeps the column + alias suggestions.
        GATE: () => this.isDoublePrecisionLiteral(),
        ALT: () => this.SUBRULE(this.doublePrecisionLiteral),
      },
      {
        ALT: () => {
          this.CONSUME(LParen)
          this.OR1([
            {
              GATE: () => {
                // Look ahead: if next token starts a subquery (DECLARE, WITH, or SELECT)
                const la = this.LA(1)
                return (
                  la.tokenType === Select ||
                  la.tokenType === With ||
                  la.tokenType === Declare
                )
              },
              ALT: () => this.SUBRULE(this.selectStatement),
            },
            {
              // Single expression or row constructor: (expr) or (expr, expr, ...)
              // A trailing comma is allowed: `('a',)` (DECLARE value lists)
              ALT: () => {
                this.SUBRULE(this.expression)
                this.MANY2(() => {
                  this.CONSUME1(Comma)
                  this.OPTION3({
                    GATE: () => this.LA(1).tokenType !== RParen,
                    DEF: () => this.SUBRULE1(this.expression),
                  })
                })
              },
            },
          ])
          this.CONSUME(RParen)
        },
      },
    ])
  })

  // ARRAY[...] literal: ARRAY[expr, expr, ...] or ARRAY[[...], [...], ...]
  private arrayLiteral = this.RULE("arrayLiteral", () => {
    this.CONSUME(ArrayType)
    this.SUBRULE(this.arrayBracketBody)
  })

  // Bracket body: [element, element, ...]
  // Elements can be nested bracket bodies [...] or expressions
  private arrayBracketBody = this.RULE("arrayBracketBody", () => {
    this.CONSUME(LBracket)
    this.OPTION(() => {
      this.SUBRULE(this.arrayElement)
      this.MANY(() => {
        this.CONSUME(Comma)
        this.SUBRULE1(this.arrayElement)
      })
    })
    this.CONSUME(RBracket)
  })

  // An array element is either a nested bracket body or an expression
  private arrayElement = this.RULE("arrayElement", () => {
    this.OR([
      {
        GATE: () => this.LA(1).tokenType === LBracket,
        ALT: () => this.SUBRULE(this.arrayBracketBody),
      },
      { ALT: () => this.SUBRULE(this.expression) },
    ])
  })

  private castExpression = this.RULE("castExpression", () => {
    this.CONSUME(Cast)
    this.CONSUME(LParen)
    this.SUBRULE(this.expression)
    this.CONSUME(As)
    this.SUBRULE(this.castDataType)
    this.CONSUME(RParen)
  })

  // Cast target (`::` and CAST(x AS ...)): ExpressionParser also reads the
  // multi-word spellings `timestamp[_ns] with time zone` and
  // `double precision`. They are separate alternatives (not options inside
  // dataType) so autocomplete only offers WITH after TIMESTAMP and PRECISION
  // after DOUBLE, and only where the server accepts them.
  private castDataType = this.RULE("castDataType", () => {
    this.OR({
      IGNORE_AMBIGUITIES: true,
      DEF: [
        {
          GATE: () => {
            const t1 = this.LA(1).tokenType
            return (
              (t1 === Timestamp || t1 === TimestampNs) &&
              this.LA(2).tokenType === With &&
              this.LA(3).tokenType === Time
            )
          },
          ALT: () => this.SUBRULE(this.timestampWithTimeZoneType),
        },
        {
          GATE: () => this.isDoublePrecision(),
          ALT: () => this.SUBRULE(this.doublePrecisionType),
        },
        { ALT: () => this.SUBRULE(this.dataType) },
      ],
    })
  })

  private isDoublePrecision(): boolean {
    return this.LA(1).tokenType === Double && this.LA(2).tokenType === Precision
  }

  private timestampWithTimeZoneType = this.RULE(
    "timestampWithTimeZoneType",
    () => {
      this.OR([
        { ALT: () => this.CONSUME(Timestamp) },
        { ALT: () => this.CONSUME(TimestampNs) },
      ])
      this.CONSUME(With)
      this.CONSUME(Time)
      this.CONSUME(Zone)
    },
  )

  private doublePrecisionType = this.RULE("doublePrecisionType", () => {
    this.CONSUME(Double)
    this.CONSUME(Precision)
    // Array dimensions: DOUBLE PRECISION[], DOUBLE PRECISION[][]
    this.MANY(() => {
      this.CONSUME(LBracket)
      this.CONSUME(RBracket)
    })
  })

  private dataType = this.RULE("dataType", () => {
    this.OR([
      { ALT: () => this.CONSUME(Symbol) },
      { ALT: () => this.CONSUME(Timestamp) },
      { ALT: () => this.CONSUME(Date) },
      { ALT: () => this.CONSUME(Int) },
      { ALT: () => this.CONSUME(Integer) },
      { ALT: () => this.CONSUME(Long) },
      { ALT: () => this.CONSUME(Long128) },
      { ALT: () => this.CONSUME(Long256) },
      { ALT: () => this.CONSUME(Short) },
      { ALT: () => this.CONSUME(Byte) },
      { ALT: () => this.CONSUME(Float) },
      { ALT: () => this.CONSUME(Double) },
      { ALT: () => this.CONSUME(Boolean) },
      { ALT: () => this.CONSUME(String) },
      { ALT: () => this.CONSUME(Char) },
      { ALT: () => this.CONSUME(Binary) },
      { ALT: () => this.CONSUME(Uuid) },
      { ALT: () => this.CONSUME(Ipv4) },
      {
        ALT: () => {
          this.CONSUME(Geohash)
          // Optional precision: GEOHASH(4b), GEOHASH(8c)
          this.OPTION2(() => {
            this.CONSUME1(LParen)
            this.CONSUME2(NumberLiteral) // precision
            this.SUBRULE(this.identifier) // unit: b (bits) or c (chars)
            this.CONSUME1(RParen)
          })
        },
      },
      { ALT: () => this.CONSUME(Varchar) },
      {
        ALT: () => {
          this.CONSUME(Decimal)
          this.OPTION(() => {
            this.CONSUME(LParen)
            this.CONSUME(NumberLiteral)
            this.OPTION1(() => {
              this.CONSUME(Comma)
              this.CONSUME1(NumberLiteral)
            })
            this.CONSUME(RParen)
          })
        },
      },
      { ALT: () => this.CONSUME(Interval) },
      { ALT: () => this.CONSUME(TimestampNs) },
      // PG aliases (ColumnType.nameTypeMap)
      { ALT: () => this.CONSUME(Text) },
      { ALT: () => this.CONSUME(Smallint) },
      { ALT: () => this.CONSUME(Bigint) },
      { ALT: () => this.CONSUME(Real) },
      { ALT: () => this.CONSUME(Bytea) },
      { ALT: () => this.CONSUME(Regclass) },
      { ALT: () => this.CONSUME(Regprocedure) },
      // Lenient compatibility; bare ARRAY is not suggested as a type.
      { ALT: () => this.CONSUME(ArrayType) },
      { ALT: () => this.CONSUME(Identifier) }, // For custom types
    ])
    // Optional array dimensions: DOUBLE[], DOUBLE[][]
    this.MANY(() => {
      this.CONSUME(LBracket)
      this.CONSUME(RBracket)
    })
  })

  private caseExpression = this.RULE("caseExpression", () => {
    this.CONSUME(Case)
    // Simple CASE: CASE expr WHEN val THEN res ... END
    // Searched CASE: CASE WHEN cond THEN res ... END
    // If next token is not WHEN, parse the operand expression first
    this.OPTION2(() => {
      // GATE: only parse operand if next token is NOT When
      if (this.LA(1).tokenType !== When) {
        this.SUBRULE3(this.expression) // operand
      } else {
        return // skip — it's a searched CASE
      }
    })
    this.AT_LEAST_ONE(() => {
      this.CONSUME(When)
      this.SUBRULE(this.expression)
      this.CONSUME(Then)
      this.SUBRULE1(this.expression)
    })
    this.OPTION(() => {
      this.CONSUME(Else)
      this.SUBRULE2(this.expression)
    })
    this.CONSUME(End)
  })

  // Function name: identifier + keywords that are valid function names but not general identifiers
  // Left and Right are excluded from the general identifier rule because they conflict
  // with LEFT JOIN / RIGHT JOIN in tableRef alias parsing. They are only valid as function names.
  private functionName = this.RULE("functionName", () => {
    this.OR([
      { ALT: () => this.SUBRULE(this.identifier) },
      { ALT: () => this.CONSUME(Left) },
      { ALT: () => this.CONSUME(Right) },
    ])
  })

  private functionCall = this.RULE("functionCall", () => {
    this.SUBRULE(this.functionName)
    this.CONSUME(LParen)
    this.OPTION(() => {
      this.OR([
        { ALT: () => this.CONSUME(Star) },
        {
          ALT: () => {
            this.OPTION2(() => this.CONSUME(Distinct))
            this.SUBRULE(this.expression)
            this.MANY(() => {
              // Comma separates args; FROM separates extract(field FROM expr)
              this.OR2([
                { ALT: () => this.CONSUME(Comma) },
                { ALT: () => this.CONSUME(From) },
              ])
              this.SUBRULE1(this.expression)
            })
          },
        },
      ])
    })
    this.CONSUME(RParen)
    // Optional IGNORE NULLS / RESPECT NULLS (e.g., first_value(price) IGNORE NULLS)
    this.OPTION3(() => {
      this.OR3([
        { ALT: () => this.CONSUME(Ignore) },
        { ALT: () => this.CONSUME(Respect) },
      ])
      this.CONSUME(Nulls)
    })
    this.OPTION1(() => this.SUBRULE(this.overClause))
  })

  // Identifier-based expression: column ref or function call (possibly schema-qualified)
  // Parses: qualifiedName [( [args] ) [IGNORE NULLS] [OVER (...)]]
  // This handles both `schema.func(args)` and `schema.column` in one rule,
  // deciding based on whether `(` follows the name.
  // timestamp with time zone '2020-12-31 15:15:51.663+00:00'
  // (ExpressionParser: the literal branch accepts WITH TIME ZONE after a
  // timestamp type name, then processPgTimestampCast casts the string)
  private doublePrecisionLiteral = this.RULE("doublePrecisionLiteral", () => {
    this.CONSUME(Double)
    this.CONSUME(Precision)
    this.OR([
      { ALT: () => this.CONSUME(StringLiteral) },
      { ALT: () => this.CONSUME(EscapeStringLiteral) },
    ])
  })

  private timestampWithTimeZoneLiteral = this.RULE(
    "timestampWithTimeZoneLiteral",
    () => {
      this.OR([
        { ALT: () => this.CONSUME(Timestamp) },
        { ALT: () => this.CONSUME(TimestampNs) },
      ])
      this.CONSUME(With)
      this.CONSUME(Time)
      this.CONSUME(Zone)
      this.OR1([
        { ALT: () => this.CONSUME(StringLiteral) },
        { ALT: () => this.CONSUME(EscapeStringLiteral) },
      ])
    },
  )

  // True when `first` is the only token of the qualifiedName just consumed, is
  // a castable type name, and the next token is a string constant.
  private isTypedLiteralType(first: IToken): boolean {
    const internals = this as unknown as CstParserInternals & {
      input: IToken[]
    }
    if (internals.input[internals.currIdx] !== first) return false
    const isType = TYPED_LITERAL_TYPE_TOKENS.has(first.tokenType)
    const next = this.LA(1).tokenType
    return isType && (next === StringLiteral || next === EscapeStringLiteral)
  }

  private identifierExpression = this.RULE("identifierExpression", () => {
    const first = this.LA(1)
    this.SUBRULE(this.qualifiedName)
    // Typed literal: timestamp '2020-01-01', ipv4 '1.2.3.4', long '42' ...
    // The server reads a type name directly followed by a string constant as a
    // cast (ExpressionParser.processPgTimestampCast). Every castable type is a
    // non-reserved keyword, so it already arrives here as a one-part
    // qualifiedName; the trailing string turns it into a typed literal instead
    // of a column reference followed by an alias.
    this.OPTION5({
      GATE: () => this.isTypedLiteralType(first),
      DEF: () =>
        this.OR4([
          { ALT: () => this.CONSUME(StringLiteral) },
          { ALT: () => this.CONSUME(EscapeStringLiteral) },
        ]),
    })
    this.OPTION(() => {
      this.CONSUME(LParen)
      this.OR({
        MAX_LOOKAHEAD: 3,
        DEF: [
          // Subquery as function argument: touch(SELECT * FROM t)
          {
            GATE: () =>
              this.LA(1).tokenType === Select || this.LA(1).tokenType === With,
            ALT: () => this.SUBRULE(this.selectStatement),
          },
          {
            ALT: () => {
              this.OPTION1(() => {
                this.OR1([
                  { ALT: () => this.CONSUME(Star) },
                  {
                    ALT: () => {
                      this.OPTION2(() => this.CONSUME(Distinct))
                      this.SUBRULE(this.expression)
                      this.MANY(() => {
                        this.OR2([
                          { ALT: () => this.CONSUME(Comma) },
                          { ALT: () => this.CONSUME(From) },
                        ])
                        this.SUBRULE1(this.expression)
                      })
                    },
                  },
                ])
              })
            },
          },
        ],
      })
      this.CONSUME(RParen)
      this.OPTION3(() => {
        this.OR3([
          { ALT: () => this.CONSUME(Ignore) },
          { ALT: () => this.CONSUME(Respect) },
        ])
        this.CONSUME(Nulls)
      })
      this.OPTION4(() => this.SUBRULE(this.overClause))
    })
  })

  private overClause = this.RULE("overClause", () => {
    this.CONSUME(Over)
    this.OR([
      {
        ALT: () => {
          this.CONSUME(LParen)
          this.OPTION(() => this.SUBRULE(this.windowPartitionByClause))
          this.OPTION1(() => this.SUBRULE(this.orderByClause))
          this.OPTION2(() => this.SUBRULE(this.windowFrameClause))
          this.OPTION3(() => this.SUBRULE(this.anchorClause))
          this.CONSUME(RParen)
        },
      },
      // Named window reference: OVER w
      { ALT: () => this.SUBRULE(this.identifier) },
    ])
  })

  // ==========================================================================
  // Named window clause (SELECT ... WINDOW w AS (...)).
  // Introduced in QuestDB PR #6746 (Feb 2026).
  // Syntax: WINDOW name AS ( [base_name] [PARTITION BY ...] [ORDER BY ...]
  //                          [frame] [exclude] ) [, name AS (...)]
  // ==========================================================================
  private windowClause = this.RULE("windowClause", () => {
    this.CONSUME(Window)
    this.SUBRULE(this.namedWindow)
    this.MANY(() => {
      this.CONSUME(Comma)
      this.SUBRULE1(this.namedWindow)
    })
  })

  private namedWindow = this.RULE("namedWindow", () => {
    this.SUBRULE(this.identifier)
    this.CONSUME(As)
    this.CONSUME(LParen)
    this.SUBRULE(this.windowSpec)
    this.CONSUME(RParen)
  })

  private windowSpec = this.RULE("windowSpec", () => {
    // Optional base window name (window inheritance). Matches the Java
    // parser's logic: a bare non-keyword identifier followed by ')' or a
    // window-spec keyword signals inheritance (e.g. WINDOW w2 AS (w1) or
    // (w1 ORDER BY x)). If the first token is already a spec keyword,
    // there is no base window.
    this.OPTION({
      GATE: () => {
        const la1Tok = this.LA(1)
        const isIdentifierLike =
          la1Tok.tokenType === Identifier ||
          la1Tok.tokenType === QuotedIdentifier ||
          tokenMatcher(la1Tok, IdentifierKeyword)
        if (!isIdentifierLike) return false
        const la2 = this.LA(2).tokenType
        return (
          la2 === RParen ||
          la2 === Partition ||
          la2 === Order ||
          la2 === Rows ||
          la2 === Range ||
          la2 === Cumulative ||
          la2 === Groups
        )
      },
      DEF: () => this.SUBRULE(this.identifier),
    })
    this.OPTION1(() => this.SUBRULE(this.windowPartitionByClause))
    this.OPTION2(() => this.SUBRULE(this.orderByClause))
    this.OPTION3(() => this.SUBRULE(this.windowFrameClause))
    this.OPTION4(() => this.SUBRULE(this.anchorClause))
  })

  private windowPartitionByClause = this.RULE("windowPartitionByClause", () => {
    this.CONSUME(Partition)
    this.CONSUME(By)
    this.SUBRULE(this.expression)
    this.MANY(() => {
      this.CONSUME(Comma)
      this.SUBRULE1(this.expression)
    })
  })

  private windowFrameClause = this.RULE("windowFrameClause", () => {
    this.OR([
      { ALT: () => this.CONSUME(Rows) },
      { ALT: () => this.CONSUME(Range) },
      { ALT: () => this.CONSUME(Groups) },
      { ALT: () => this.CONSUME(Cumulative) },
    ])
    this.OPTION(() => {
      this.OR1([
        {
          ALT: () => {
            this.CONSUME(Between)
            this.SUBRULE(this.windowFrameBound)
            this.CONSUME(And)
            this.SUBRULE1(this.windowFrameBound)
          },
        },
        {
          ALT: () => this.SUBRULE2(this.windowFrameBound),
        },
      ])
    })
    // Optional EXCLUDE clause: CURRENT ROW | GROUP | TIES | NO OTHERS
    // (ExpressionParser.parseWindowFrameClause)
    this.OPTION1(() => {
      this.CONSUME(Exclude)
      this.OR2([
        {
          ALT: () => {
            this.CONSUME(Current)
            this.CONSUME(Row)
          },
        },
        { ALT: () => this.CONSUME(Group) },
        { ALT: () => this.CONSUME(Ties) },
        {
          ALT: () => {
            this.CONSUME(No)
            this.CONSUME(Others)
          },
        },
      ])
    })
  })

  private windowFrameBound = this.RULE("windowFrameBound", () => {
    this.OR([
      {
        GATE: () => this.LA(1).tokenType === Unbounded,
        ALT: () => {
          this.CONSUME(Unbounded)
          this.OR1([
            { ALT: () => this.CONSUME(Preceding) },
            { ALT: () => this.CONSUME(Following) },
          ])
        },
      },
      {
        GATE: () => this.LA(1).tokenType === Current,
        ALT: () => {
          this.CONSUME(Current)
          this.CONSUME(Row)
        },
      },
      {
        // NumberLiteral/StringLiteral timeUnit PRECEDING/FOLLOWING — must come before generic expression
        GATE: () => {
          const la1 = this.LA(1).tokenType
          if (la1 === DurationLiteral) return true
          return (
            (la1 === NumberLiteral || la1 === StringLiteral) &&
            this.isTimeUnit(this.LA(2).tokenType)
          )
        },
        ALT: () => {
          this.SUBRULE(this.durationExpression)
          this.OR3([
            { ALT: () => this.CONSUME2(Preceding) },
            { ALT: () => this.CONSUME2(Following) },
          ])
        },
      },
      {
        ALT: () => {
          this.SUBRULE(this.expression)
          this.OR2([
            { ALT: () => this.CONSUME1(Preceding) },
            { ALT: () => this.CONSUME1(Following) },
          ])
        },
      },
    ])
  })

  // ==========================================================================
  // Basic Elements
  // ==========================================================================

  private literal = this.RULE("literal", () => {
    this.OR([
      { ALT: () => this.CONSUME(NumberLiteral) },
      { ALT: () => this.CONSUME(StringLiteral) },
      { ALT: () => this.CONSUME(True) },
      { ALT: () => this.CONSUME(False) },
      { ALT: () => this.CONSUME(Null) },
      { ALT: () => this.CONSUME(LongLiteral) },
      { ALT: () => this.CONSUME(DecimalLiteral) },
      { ALT: () => this.CONSUME(DurationLiteral) },
      { ALT: () => this.CONSUME(GeohashLiteral) },
      { ALT: () => this.CONSUME(GeohashBinaryLiteral) },
      { ALT: () => this.CONSUME(NaN) },
      { ALT: () => this.CONSUME(HexLiteral) },
      { ALT: () => this.CONSUME(FloatLiteral) },
      { ALT: () => this.CONSUME(EscapeStringLiteral) },
    ])
  })

  private booleanLiteral = this.RULE("booleanLiteral", () => {
    this.OR([
      { ALT: () => this.CONSUME(True) },
      { ALT: () => this.CONSUME(False) },
    ])
  })

  // Password value: the server reads any token, unquoted and case-sensitive
  // (EntSqlCompilerImpl.parsePassword): 'pw', pw, null, 1234. Its own rule so
  // the formatter treats it as a value and never capitalizes it.
  private passwordValue = this.RULE("passwordValue", () => {
    this.OR({
      // The specific alternatives come first; AnyKeyword (every keyword,
      // reserved or not) overlaps them on purpose.
      IGNORE_AMBIGUITIES: true,
      DEF: [
        { ALT: () => this.CONSUME(StringLiteral) },
        { ALT: () => this.CONSUME(Null) },
        { ALT: () => this.CONSUME(True) },
        { ALT: () => this.CONSUME(False) },
        { ALT: () => this.CONSUME(DurationLiteral) },
        { ALT: () => this.CONSUME(LongLiteral) },
        { ALT: () => this.CONSUME(DecimalLiteral) },
        { ALT: () => this.CONSUME(FloatLiteral) },
        { ALT: () => this.CONSUME(HexLiteral) },
        { ALT: () => this.CONSUME(NumberLiteral) },
        { ALT: () => this.SUBRULE(this.identifier) },
        { ALT: () => this.CONSUME(MalformedDurationLiteral) },
        { ALT: () => this.CONSUME(AnyKeyword) },
        // @x and $1 are one server token (abc@def via the glue below)
        { ALT: () => this.CONSUME(VariableReference) },
        { ALT: () => this.CONSUME(BindVariable) },
        // @ before a digit, trailing or alone (@123, abc@, @): bare AtSign
        { ALT: () => this.CONSUME(AtSign) },
      ],
    })
    // The server reads one whitespace-delimited token; this lexer may split
    // it (`1G` = NumberLiteral + Identifier). Glue the unquoted pieces back
    // together; a quoted value ends on its own (`'pw'OWNED BY g`).
    this.MANY({
      GATE: () => this.nextTokenIsGlued(),
      DEF: () => {
        this.OR1({
          IGNORE_AMBIGUITIES: true,
          DEF: [
            { ALT: () => this.CONSUME1(NumberLiteral) },
            { ALT: () => this.CONSUME1(DurationLiteral) },
            { ALT: () => this.CONSUME1(MalformedDurationLiteral) },
            { ALT: () => this.SUBRULE1(this.identifier) },
            { ALT: () => this.CONSUME1(AnyKeyword) },
            { ALT: () => this.CONSUME1(VariableReference) },
            { ALT: () => this.CONSUME1(BindVariable) },
            { ALT: () => this.CONSUME1(AtSign) },
          ],
        })
      },
    })
  })

  // LA(1) starts exactly where the last consumed token ended (no whitespace).
  private nextTokenIsGlued(): boolean {
    const internals = this as unknown as CstParserInternals & {
      input: IToken[]
    }
    const prev = internals.input[internals.currIdx]
    const next = this.LA(1)
    return (
      prev !== undefined &&
      prev.endOffset !== undefined &&
      next.startOffset === prev.endOffset + 1 &&
      !QUOTED_TOKEN_NAMES.has(prev.tokenType.name) &&
      !QUOTED_TOKEN_NAMES.has(next.tokenType.name)
    )
  }

  private stringOrIdentifier = this.RULE("stringOrIdentifier", () => {
    this.OR([
      { ALT: () => this.CONSUME(StringLiteral) },
      { ALT: () => this.SUBRULE(this.identifier) },
    ])
  })

  // Accepts StringLiteral or qualifiedName (dot-separated identifiers).
  // Used for entity names (views, materialized views) that can be quoted.
  private stringOrQualifiedName = this.RULE("stringOrQualifiedName", () => {
    this.OR([
      { ALT: () => this.CONSUME(StringLiteral) },
      { ALT: () => this.SUBRULE(this.qualifiedName) },
    ])
  })

  private intervalValue = this.RULE("intervalValue", () => {
    this.OR([
      { ALT: () => this.CONSUME(DurationLiteral) },
      { ALT: () => this.CONSUME(LongLiteral) },
      { ALT: () => this.CONSUME(NumberLiteral) },
      { ALT: () => this.CONSUME(StringLiteral) },
      { ALT: () => this.SUBRULE(this.identifier) },
    ])
  })

  private timeZoneValue = this.RULE("timeZoneValue", () => {
    this.OR([
      { ALT: () => this.CONSUME(StringLiteral) },
      { ALT: () => this.SUBRULE(this.identifier) },
    ])
  })

  private columnRef = this.RULE("columnRef", () => {
    this.SUBRULE(this.qualifiedName)
  })

  // Wrapper for qualifiedName in table/view name positions.
  // Mirrors columnRef but for table references, so computeContentAssist
  // ruleStack includes "tableName" → autocomplete suggests existing tables.
  private tableName = this.RULE("tableName", () => {
    this.SUBRULE(this.qualifiedName)
  })

  // Accepts StringLiteral or tableName. Used for table references that
  // can be quoted (INSERT INTO, RENAME TABLE, ALTER TABLE).
  private tableNameOrString = this.RULE("tableNameOrString", () => {
    this.OR([
      { ALT: () => this.CONSUME(StringLiteral) },
      { ALT: () => this.SUBRULE(this.tableName) },
    ])
  })

  private qualifiedName = this.RULE("qualifiedName", () => {
    this.SUBRULE(this.identifier)
    this.MANY(() => {
      this.CONSUME(Dot)
      this.SUBRULE1(this.identifier)
    })
  })

  private identifier = this.RULE("identifier", () => {
    // Uses the IdentifierKeyword token category to match any non-reserved
    // keyword token as an identifier, avoiding a 160+ alternative OR that
    // would make performSelfAnalysis() extremely slow.
    // See tokens.ts IDENTIFIER_KEYWORD_NAMES for the full list.
    // QuestDB accepts single-quoted strings in identifier positions (table names,
    // column names, aliases), so StringLiteral is accepted here alongside QuotedIdentifier.
    this.OR([
      { ALT: () => this.CONSUME(Identifier) },
      { ALT: () => this.CONSUME(QuotedIdentifier) },
      { ALT: () => this.CONSUME(StringLiteral) },
      { ALT: () => this.CONSUME(IdentifierKeyword) },
    ])
  })
}

// =============================================================================
// Parser Instance
// =============================================================================

export const parser = new QuestDBParser()

export function parse(input: string) {
  const lexResult = tokenize(input)

  parser.input = lexResult.tokens
  const cst = parser.statements()

  return {
    cst,
    lexErrors: lexResult.errors,
    parseErrors: parser.errors,
  }
}
