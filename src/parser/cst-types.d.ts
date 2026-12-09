import type { CstNode, ICstVisitor, IToken } from "chevrotain";

export interface StatementsCstNode extends CstNode {
  name: "statements";
  children: StatementsCstChildren;
}

export type StatementsCstChildren = {
  Semicolon?: (IToken)[];
  statement?: StatementCstNode[];
};

export interface StatementCstNode extends CstNode {
  name: "statement";
  children: StatementCstChildren;
}

export type StatementCstChildren = {
  withStatement?: WithStatementCstNode[];
  insertStatement?: InsertStatementCstNode[];
  updateStatement?: UpdateStatementCstNode[];
  selectStatement?: SelectStatementCstNode[];
  createStatement?: CreateStatementCstNode[];
  dropStatement?: DropStatementCstNode[];
  truncateTableStatement?: TruncateTableStatementCstNode[];
  renameTableStatement?: RenameTableStatementCstNode[];
  addUserStatement?: AddUserStatementCstNode[];
  removeUserStatement?: RemoveUserStatementCstNode[];
  assumeServiceAccountStatement?: AssumeServiceAccountStatementCstNode[];
  exitServiceAccountStatement?: ExitServiceAccountStatementCstNode[];
  cancelQueryStatement?: CancelQueryStatementCstNode[];
  showStatement?: ShowStatementCstNode[];
  explainStatement?: ExplainStatementCstNode[];
  alterStatement?: AlterStatementCstNode[];
  copyStatement?: CopyStatementCstNode[];
  checkpointStatement?: CheckpointStatementCstNode[];
  snapshotStatement?: SnapshotStatementCstNode[];
  grantAssumeServiceAccountStatement?: GrantAssumeServiceAccountStatementCstNode[];
  revokeAssumeServiceAccountStatement?: RevokeAssumeServiceAccountStatementCstNode[];
  grantStatement?: GrantStatementCstNode[];
  revokeStatement?: RevokeStatementCstNode[];
  vacuumTableStatement?: VacuumTableStatementCstNode[];
  resumeWalStatement?: ResumeWalStatementCstNode[];
  setTypeStatement?: SetTypeStatementCstNode[];
  setStatement?: SetStatementCstNode[];
  transactionStatement?: TransactionStatementCstNode[];
  deallocateStatement?: DeallocateStatementCstNode[];
  pgNoOpStatement?: PgNoOpStatementCstNode[];
  reindexTableStatement?: ReindexTableStatementCstNode[];
  refreshMaterializedViewStatement?: RefreshMaterializedViewStatementCstNode[];
  pivotStatement?: PivotStatementCstNode[];
  backupStatement?: BackupStatementCstNode[];
  restoreTableStatement?: RestoreTableStatementCstNode[];
  switchStatement?: SwitchStatementCstNode[];
  compileViewStatement?: CompileViewStatementCstNode[];
  implicitSelectStatement?: ImplicitSelectStatementCstNode[];
};

export interface WithStatementCstNode extends CstNode {
  name: "withStatement";
  children: WithStatementCstChildren;
}

export type WithStatementCstChildren = {
  withClause: WithClauseCstNode[];
  insertStatement?: InsertStatementCstNode[];
  updateStatement?: UpdateStatementCstNode[];
  selectBody?: SelectBodyCstNode[];
  implicitSelectStatement?: ImplicitSelectStatementCstNode[];
};

export interface SelectStatementCstNode extends CstNode {
  name: "selectStatement";
  children: SelectStatementCstChildren;
}

export type SelectStatementCstChildren = {
  declareClause?: DeclareClauseCstNode[];
  withClause?: (WithClauseCstNode)[];
  selectBody?: (SelectBodyCstNode)[];
  implicitSelectStatement?: ImplicitSelectStatementCstNode[];
};

export interface SelectBodyCstNode extends CstNode {
  name: "selectBody";
  children: SelectBodyCstChildren;
}

export type SelectBodyCstChildren = {
  simpleSelect: SimpleSelectCstNode[];
  setOperation?: SetOperationCstNode[];
};

export interface WithClauseCstNode extends CstNode {
  name: "withClause";
  children: WithClauseCstChildren;
}

export type WithClauseCstChildren = {
  With: IToken[];
  cteDefinition: (CteDefinitionCstNode)[];
  Comma?: IToken[];
};

export interface CteDefinitionCstNode extends CstNode {
  name: "cteDefinition";
  children: CteDefinitionCstChildren;
}

export type CteDefinitionCstChildren = {
  identifier: IdentifierCstNode[];
  As: IToken[];
  LParen: IToken[];
  selectStatement?: SelectStatementCstNode[];
  implicitSelectStatement?: ImplicitSelectStatementCstNode[];
  RParen: IToken[];
};

export interface SimpleSelectCstNode extends CstNode {
  name: "simpleSelect";
  children: SimpleSelectCstChildren;
}

export type SimpleSelectCstChildren = {
  Select: IToken[];
  Distinct?: IToken[];
  selectList: SelectListCstNode[];
  From?: IToken[];
  fromClause?: FromClauseCstNode[];
  latestOnClause?: (LatestOnClauseCstNode)[];
  whereClause?: (WhereClauseCstNode)[];
  Pivot?: (IToken)[];
  LParen?: (IToken)[];
  pivotBody?: (PivotBodyCstNode)[];
  RParen?: (IToken)[];
  As?: (IToken)[];
  pivotAlias?: (IdentifierCstNode)[];
  sampleByClause?: (SampleByClauseCstNode)[];
  groupByClause?: (GroupByClauseCstNode)[];
  windowClause?: WindowClauseCstNode[];
  subsampleClause?: SubsampleClauseCstNode[];
  orderByClause?: OrderByClauseCstNode[];
  limitClause?: LimitClauseCstNode[];
};

export interface SetOperationCstNode extends CstNode {
  name: "setOperation";
  children: SetOperationCstChildren;
}

export type SetOperationCstChildren = {
  Union?: IToken[];
  All?: (IToken)[];
  Distinct?: IToken[];
  Except?: IToken[];
  Intersect?: IToken[];
  simpleSelect?: SimpleSelectCstNode[];
  selectStatement?: SelectStatementCstNode[];
  implicitSelectBody?: ImplicitSelectBodyCstNode[];
};

export interface SelectListCstNode extends CstNode {
  name: "selectList";
  children: SelectListCstChildren;
}

export type SelectListCstChildren = {
  Star?: IToken[];
  Comma?: (IToken)[];
  selectItem?: (SelectItemCstNode)[];
};

export interface SelectItemCstNode extends CstNode {
  name: "selectItem";
  children: SelectItemCstChildren;
}

export type SelectItemCstChildren = {
  qualifiedStar?: QualifiedStarCstNode[];
  Star?: IToken[];
  expression?: ExpressionCstNode[];
  As?: IToken[];
  identifier?: IdentifierCstNode[];
};

export interface QualifiedStarCstNode extends CstNode {
  name: "qualifiedStar";
  children: QualifiedStarCstChildren;
}

export type QualifiedStarCstChildren = {
  identifier: (IdentifierCstNode)[];
  Dot: (IToken)[];
  Star: IToken[];
};

export interface FromClauseCstNode extends CstNode {
  name: "fromClause";
  children: FromClauseCstChildren;
}

export type FromClauseCstChildren = {
  fromSource: (FromSourceCstNode)[];
  joinClause?: JoinClauseCstNode[];
  Comma?: IToken[];
  Lateral?: IToken[];
};

export interface FromSourceCstNode extends CstNode {
  name: "fromSource";
  children: FromSourceCstChildren;
}

export type FromSourceCstChildren = {
  unnestClause?: UnnestClauseCstNode[];
  tableRef?: TableRefCstNode[];
};

export interface UnnestArgCstNode extends CstNode {
  name: "unnestArg";
  children: UnnestArgCstChildren;
}

export type UnnestArgCstChildren = {
  expression: ExpressionCstNode[];
  Columns?: IToken[];
  LParen?: IToken[];
  unnestColumnDef?: (UnnestColumnDefCstNode)[];
  Comma?: IToken[];
  RParen?: IToken[];
};

export interface UnnestColumnDefCstNode extends CstNode {
  name: "unnestColumnDef";
  children: UnnestColumnDefCstChildren;
}

export type UnnestColumnDefCstChildren = {
  identifier: IdentifierCstNode[];
  dataType: DataTypeCstNode[];
};

export interface UnnestClauseCstNode extends CstNode {
  name: "unnestClause";
  children: UnnestClauseCstChildren;
}

export type UnnestClauseCstChildren = {
  Unnest: IToken[];
  LParen: (IToken)[];
  unnestArg: (UnnestArgCstNode)[];
  Comma?: (IToken)[];
  RParen: (IToken)[];
  With?: IToken[];
  Ordinality?: IToken[];
  As?: IToken[];
  unnestAlias?: (IdentifierCstNode)[];
  identifier?: (IdentifierCstNode)[];
};

export interface ImplicitSelectBodyCstNode extends CstNode {
  name: "implicitSelectBody";
  children: ImplicitSelectBodyCstChildren;
}

export type ImplicitSelectBodyCstChildren = {
  fromClause: FromClauseCstNode[];
  latestOnClause?: (LatestOnClauseCstNode)[];
  whereClause?: (WhereClauseCstNode)[];
  Pivot?: (IToken)[];
  LParen?: (IToken)[];
  pivotBody?: (PivotBodyCstNode)[];
  RParen?: (IToken)[];
  As?: (IToken)[];
  pivotAlias?: (IdentifierCstNode)[];
  sampleByClause?: (SampleByClauseCstNode)[];
  groupByClause?: (GroupByClauseCstNode)[];
  subsampleClause?: SubsampleClauseCstNode[];
  orderByClause?: OrderByClauseCstNode[];
  limitClause?: LimitClauseCstNode[];
};

export interface ImplicitSelectStatementCstNode extends CstNode {
  name: "implicitSelectStatement";
  children: ImplicitSelectStatementCstChildren;
}

export type ImplicitSelectStatementCstChildren = {
  implicitSelectBody: ImplicitSelectBodyCstNode[];
  setOperation?: SetOperationCstNode[];
};

export interface TableRefCstNode extends CstNode {
  name: "tableRef";
  children: TableRefCstChildren;
}

export type TableRefCstChildren = {
  LParen?: (IToken)[];
  selectStatement?: SelectStatementCstNode[];
  RParen?: (IToken)[];
  showStatement?: ShowStatementCstNode[];
  implicitSelectStatement?: ImplicitSelectStatementCstNode[];
  VariableReference?: IToken[];
  StringLiteral?: IToken[];
  tableName?: TableNameCstNode[];
  tableFunctionCall?: TableFunctionCallCstNode[];
  Timestamp?: IToken[];
  columnRef?: ColumnRefCstNode[];
  As?: IToken[];
  identifier?: (IdentifierCstNode)[];
  aliasTimestampDesignation?: AliasTimestampDesignationCstNode[];
};

export interface AliasTimestampDesignationCstNode extends CstNode {
  name: "aliasTimestampDesignation";
  children: AliasTimestampDesignationCstChildren;
}

export type AliasTimestampDesignationCstChildren = {
  Timestamp: IToken[];
  LParen: IToken[];
  columnRef: ColumnRefCstNode[];
  RParen: IToken[];
};

export interface TableFunctionCallCstNode extends CstNode {
  name: "tableFunctionCall";
  children: TableFunctionCallCstChildren;
}

export type TableFunctionCallCstChildren = {
  tableFunctionName: TableFunctionNameCstNode[];
  LParen: IToken[];
  expression?: (ExpressionCstNode)[];
  Comma?: IToken[];
  RParen: IToken[];
};

export interface TableFunctionNameCstNode extends CstNode {
  name: "tableFunctionName";
  children: TableFunctionNameCstChildren;
}

export type TableFunctionNameCstChildren = {
  identifier: (IdentifierCstNode)[];
  Dot?: IToken[];
};

export interface JoinClauseCstNode extends CstNode {
  name: "joinClause";
  children: JoinClauseCstChildren;
}

export type JoinClauseCstChildren = {
  asofLtJoin?: AsofLtJoinCstNode[];
  spliceJoin?: SpliceJoinCstNode[];
  windowJoin?: WindowJoinCstNode[];
  horizonJoin?: HorizonJoinCstNode[];
  standardJoin?: StandardJoinCstNode[];
};

export interface AsofLtJoinCstNode extends CstNode {
  name: "asofLtJoin";
  children: AsofLtJoinCstChildren;
}

export type AsofLtJoinCstChildren = {
  Asof?: IToken[];
  Lt?: IToken[];
  Join: IToken[];
  tableRef: TableRefCstNode[];
  On?: IToken[];
  expression?: ExpressionCstNode[];
  Tolerance?: IToken[];
  DurationLiteral?: IToken[];
};

export interface SpliceJoinCstNode extends CstNode {
  name: "spliceJoin";
  children: SpliceJoinCstChildren;
}

export type SpliceJoinCstChildren = {
  Splice: IToken[];
  Join: IToken[];
  tableRef: TableRefCstNode[];
  On?: IToken[];
  expression?: ExpressionCstNode[];
};

export interface WindowJoinCstNode extends CstNode {
  name: "windowJoin";
  children: WindowJoinCstChildren;
}

export type WindowJoinCstChildren = {
  Window?: IToken[];
  Prevailing?: (IToken)[];
  Join: IToken[];
  tableRef: TableRefCstNode[];
  On?: IToken[];
  expression?: ExpressionCstNode[];
  Range?: IToken[];
  Between?: IToken[];
  windowJoinBound?: (WindowJoinBoundCstNode)[];
  And?: IToken[];
  Include?: IToken[];
  Exclude?: IToken[];
};

export interface HorizonJoinCstNode extends CstNode {
  name: "horizonJoin";
  children: HorizonJoinCstChildren;
}

export type HorizonJoinCstChildren = {
  Horizon: IToken[];
  Join: IToken[];
  tableRef: TableRefCstNode[];
  On?: IToken[];
  expression?: ExpressionCstNode[];
  Range?: IToken[];
  From?: IToken[];
  horizonOffset?: (HorizonOffsetCstNode)[];
  To?: IToken[];
  Step?: IToken[];
  As?: (IToken)[];
  identifier?: (IdentifierCstNode)[];
  List?: IToken[];
  LParen?: IToken[];
  Comma?: IToken[];
  RParen?: IToken[];
};

export interface HorizonOffsetCstNode extends CstNode {
  name: "horizonOffset";
  children: HorizonOffsetCstChildren;
}

export type HorizonOffsetCstChildren = {
  Minus?: IToken[];
  Plus?: IToken[];
  DurationLiteral?: IToken[];
  NumberLiteral?: IToken[];
};

export interface StandardJoinCstNode extends CstNode {
  name: "standardJoin";
  children: StandardJoinCstChildren;
}

export type StandardJoinCstChildren = {
  Left?: IToken[];
  Outer?: (IToken)[];
  Right?: IToken[];
  Full?: IToken[];
  Inner?: IToken[];
  Cross?: IToken[];
  Join: IToken[];
  Lateral?: IToken[];
  fromSource: FromSourceCstNode[];
  On?: IToken[];
  expression?: ExpressionCstNode[];
};

export interface WindowJoinBoundCstNode extends CstNode {
  name: "windowJoinBound";
  children: WindowJoinBoundCstChildren;
}

export type WindowJoinBoundCstChildren = {
  Current?: IToken[];
  Row?: IToken[];
  Preceding?: (IToken)[];
  Following?: (IToken)[];
  durationExpression?: DurationExpressionCstNode[];
  expression?: ExpressionCstNode[];
  timeUnit?: TimeUnitCstNode[];
};

export interface DurationExpressionCstNode extends CstNode {
  name: "durationExpression";
  children: DurationExpressionCstChildren;
}

export type DurationExpressionCstChildren = {
  DurationLiteral?: IToken[];
  NumberLiteral?: IToken[];
  StringLiteral?: IToken[];
  timeUnit?: TimeUnitCstNode[];
};

export interface WhereClauseCstNode extends CstNode {
  name: "whereClause";
  children: WhereClauseCstChildren;
}

export type WhereClauseCstChildren = {
  Where: IToken[];
  expression: ExpressionCstNode[];
};

export interface SampleByClauseCstNode extends CstNode {
  name: "sampleByClause";
  children: SampleByClauseCstChildren;
}

export type SampleByClauseCstChildren = {
  Sample: IToken[];
  By: IToken[];
  Identifier?: IToken[];
  sampleByExpression?: ExpressionCstNode[];
  sampleByUnit?: IToken[];
  groupingSetsSpec?: GroupingSetsSpecCstNode[];
  fromToClause?: FromToClauseCstNode[];
  fillClause?: FillClauseCstNode[];
  alignToClause?: AlignToClauseCstNode[];
};

export interface LatestOnClauseCstNode extends CstNode {
  name: "latestOnClause";
  children: LatestOnClauseCstChildren;
}

export type LatestOnClauseCstChildren = {
  Latest: IToken[];
  On?: IToken[];
  latestOnColumn?: (LatestOnColumnCstNode)[];
  Partition?: IToken[];
  By?: (IToken)[];
  Comma?: (IToken)[];
};

export interface LatestOnColumnCstNode extends CstNode {
  name: "latestOnColumn";
  children: LatestOnColumnCstChildren;
}

export type LatestOnColumnCstChildren = {
  VariableReference?: IToken[];
  columnRef?: ColumnRefCstNode[];
};

export interface SubsampleClauseCstNode extends CstNode {
  name: "subsampleClause";
  children: SubsampleClauseCstChildren;
}

export type SubsampleClauseCstChildren = {
  Subsample: IToken[];
  identifier: IdentifierCstNode[];
  LParen: IToken[];
  expression: (ExpressionCstNode)[];
  Comma?: IToken[];
  RParen: IToken[];
};

export interface FillClauseCstNode extends CstNode {
  name: "fillClause";
  children: FillClauseCstChildren;
}

export type FillClauseCstChildren = {
  Fill: IToken[];
  LParen: IToken[];
  fillValue: (FillValueCstNode)[];
  Comma?: IToken[];
  RParen: IToken[];
};

export interface FillValueCstNode extends CstNode {
  name: "fillValue";
  children: FillValueCstChildren;
}

export type FillValueCstChildren = {
  expression: ExpressionCstNode[];
};

export interface AlignToClauseCstNode extends CstNode {
  name: "alignToClause";
  children: AlignToClauseCstChildren;
}

export type AlignToClauseCstChildren = {
  Align: IToken[];
  To: IToken[];
  First?: IToken[];
  Observation?: IToken[];
  Calendar?: IToken[];
  Time?: IToken[];
  Zone?: IToken[];
  timeZoneExpression?: ExpressionCstNode[];
  With?: IToken[];
  Offset?: IToken[];
  offsetExpression?: ExpressionCstNode[];
};

export interface FromToClauseCstNode extends CstNode {
  name: "fromToClause";
  children: FromToClauseCstChildren;
}

export type FromToClauseCstChildren = {
  From?: IToken[];
  expression?: (ExpressionCstNode)[];
  To?: (IToken)[];
};

export interface GroupByClauseCstNode extends CstNode {
  name: "groupByClause";
  children: GroupByClauseCstChildren;
}

export type GroupByClauseCstChildren = {
  Group: IToken[];
  By: IToken[];
  groupingSetsSpec?: GroupingSetsSpecCstNode[];
  expression?: (ExpressionCstNode)[];
  Comma?: (IToken)[];
  rollupOrCubeSpec?: RollupOrCubeSpecCstNode[];
};

export interface GroupingSetsSpecCstNode extends CstNode {
  name: "groupingSetsSpec";
  children: GroupingSetsSpecCstChildren;
}

export type GroupingSetsSpecCstChildren = {
  rollupOrCubeSpec?: RollupOrCubeSpecCstNode[];
  explicitGroupingSets?: ExplicitGroupingSetsCstNode[];
};

export interface RollupOrCubeSpecCstNode extends CstNode {
  name: "rollupOrCubeSpec";
  children: RollupOrCubeSpecCstChildren;
}

export type RollupOrCubeSpecCstChildren = {
  Rollup?: IToken[];
  Cube?: IToken[];
  LParen: IToken[];
  groupingKey: (GroupingKeyCstNode)[];
  Comma?: IToken[];
  RParen: IToken[];
};

export interface GroupingKeyCstNode extends CstNode {
  name: "groupingKey";
  children: GroupingKeyCstChildren;
}

export type GroupingKeyCstChildren = {
  LParen?: IToken[];
  groupingKey?: GroupingKeyCstNode[];
  RParen?: IToken[];
  VariableReference?: IToken[];
  columnRef?: ColumnRefCstNode[];
};

export interface ExplicitGroupingSetsCstNode extends CstNode {
  name: "explicitGroupingSets";
  children: ExplicitGroupingSetsCstChildren;
}

export type ExplicitGroupingSetsCstChildren = {
  Grouping: IToken[];
  Sets: IToken[];
  LParen: IToken[];
  groupingSet: (GroupingSetCstNode)[];
  Comma?: IToken[];
  RParen: IToken[];
};

export interface GroupingSetCstNode extends CstNode {
  name: "groupingSet";
  children: GroupingSetCstChildren;
}

export type GroupingSetCstChildren = {
  LParen: IToken[];
  groupingKey?: (GroupingKeyCstNode)[];
  Comma?: IToken[];
  RParen: IToken[];
};

export interface OrderByClauseCstNode extends CstNode {
  name: "orderByClause";
  children: OrderByClauseCstChildren;
}

export type OrderByClauseCstChildren = {
  Order: IToken[];
  By: IToken[];
  orderByItem: (OrderByItemCstNode)[];
  Comma?: IToken[];
};

export interface OrderByItemCstNode extends CstNode {
  name: "orderByItem";
  children: OrderByItemCstChildren;
}

export type OrderByItemCstChildren = {
  expression: ExpressionCstNode[];
  Asc?: IToken[];
  Desc?: IToken[];
};

export interface LimitClauseCstNode extends CstNode {
  name: "limitClause";
  children: LimitClauseCstChildren;
}

export type LimitClauseCstChildren = {
  Limit: IToken[];
  openLowerBound?: IToken[];
  expression?: (ExpressionCstNode)[];
  Comma?: IToken[];
};

export interface InsertStatementCstNode extends CstNode {
  name: "insertStatement";
  children: InsertStatementCstChildren;
}

export type InsertStatementCstChildren = {
  Insert: IToken[];
  Atomic?: IToken[];
  batchClause?: (BatchClauseCstNode)[];
  Into: IToken[];
  tableNameOrString: TableNameOrStringCstNode[];
  LParen?: IToken[];
  identifier?: (IdentifierCstNode)[];
  Comma?: IToken[];
  RParen?: IToken[];
  valuesClause?: ValuesClauseCstNode[];
  selectStatement?: SelectStatementCstNode[];
};

export interface ValuesClauseCstNode extends CstNode {
  name: "valuesClause";
  children: ValuesClauseCstChildren;
}

export type ValuesClauseCstChildren = {
  Values: IToken[];
  valuesList: (ValuesListCstNode)[];
  Comma?: IToken[];
};

export interface ValuesListCstNode extends CstNode {
  name: "valuesList";
  children: ValuesListCstChildren;
}

export type ValuesListCstChildren = {
  LParen: IToken[];
  expression: (ExpressionCstNode)[];
  Comma?: IToken[];
  RParen: IToken[];
};

export interface UpdateStatementCstNode extends CstNode {
  name: "updateStatement";
  children: UpdateStatementCstChildren;
}

export type UpdateStatementCstChildren = {
  Update: IToken[];
  tableName: TableNameCstNode[];
  As?: IToken[];
  identifier?: IdentifierCstNode[];
  Set: IToken[];
  setClause: (SetClauseCstNode)[];
  Comma?: IToken[];
  From?: IToken[];
  tableRef?: TableRefCstNode[];
  joinClause?: JoinClauseCstNode[];
  whereClause?: WhereClauseCstNode[];
};

export interface SetClauseCstNode extends CstNode {
  name: "setClause";
  children: SetClauseCstChildren;
}

export type SetClauseCstChildren = {
  columnRef: ColumnRefCstNode[];
  Equals: IToken[];
  expression: ExpressionCstNode[];
};

export interface DeclareClauseCstNode extends CstNode {
  name: "declareClause";
  children: DeclareClauseCstChildren;
}

export type DeclareClauseCstChildren = {
  Declare: IToken[];
  declareAssignment: (DeclareAssignmentCstNode)[];
  Comma?: IToken[];
};

export interface DeclareAssignmentCstNode extends CstNode {
  name: "declareAssignment";
  children: DeclareAssignmentCstChildren;
}

export type DeclareAssignmentCstChildren = {
  Overridable?: IToken[];
  Audited?: IToken[];
  VariableReference: IToken[];
  ColonEquals: IToken[];
  expression: ExpressionCstNode[];
};

export interface CreateStatementCstNode extends CstNode {
  name: "createStatement";
  children: CreateStatementCstChildren;
}

export type CreateStatementCstChildren = {
  Create: IToken[];
  createTableBody?: CreateTableBodyCstNode[];
  createMaterializedViewBody?: CreateMaterializedViewBodyCstNode[];
  createRemoteTableBody?: CreateRemoteTableBodyCstNode[];
  createLiveViewBody?: CreateLiveViewBodyCstNode[];
  createViewBody?: CreateViewBodyCstNode[];
  createUserStatement?: CreateUserStatementCstNode[];
  createGroupStatement?: CreateGroupStatementCstNode[];
  createServiceAccountStatement?: CreateServiceAccountStatementCstNode[];
  createResourceGroupStatement?: CreateResourceGroupStatementCstNode[];
};

export interface CreateViewBodyCstNode extends CstNode {
  name: "createViewBody";
  children: CreateViewBodyCstChildren;
}

export type CreateViewBodyCstChildren = {
  Or?: IToken[];
  Replace?: IToken[];
  View: IToken[];
  If?: IToken[];
  Not?: IToken[];
  Exists?: IToken[];
  stringOrQualifiedName: StringOrQualifiedNameCstNode[];
  As: IToken[];
  LParen?: (IToken)[];
  selectStatement?: (SelectStatementCstNode)[];
  RParen?: (IToken)[];
  implicitSelectStatement?: (ImplicitSelectStatementCstNode)[];
  With?: IToken[];
  Audit?: IToken[];
  Owned?: IToken[];
  By?: IToken[];
  stringOrIdentifier?: StringOrIdentifierCstNode[];
};

export interface CreateTableBodyCstNode extends CstNode {
  name: "createTableBody";
  children: CreateTableBodyCstChildren;
}

export type CreateTableBodyCstChildren = {
  Atomic?: IToken[];
  batchClause?: BatchClauseCstNode[];
  Table: IToken[];
  If?: IToken[];
  Not?: IToken[];
  Exists?: IToken[];
  stringOrQualifiedName: StringOrQualifiedNameCstNode[];
  As?: IToken[];
  LParen?: (IToken)[];
  selectStatement?: SelectStatementCstNode[];
  implicitSelectStatement?: ImplicitSelectStatementCstNode[];
  RParen?: (IToken)[];
  Comma?: (IToken)[];
  castDefinition?: CastDefinitionCstNode[];
  indexDefinition?: (IndexDefinitionCstNode)[];
  columnDefinition?: (ColumnDefinitionCstNode)[];
  Like?: IToken[];
  tableName?: TableNameCstNode[];
  Timestamp?: IToken[];
  columnRef?: ColumnRefCstNode[];
  Partition?: IToken[];
  By?: (IToken)[];
  partitionPeriod?: PartitionPeriodCstNode[];
  ttlClause?: TtlClauseCstNode[];
  optionalStoragePolicy: OptionalStoragePolicyCstNode[];
  optionalTableFormat: (OptionalTableFormatCstNode)[];
  Bypass?: IToken[];
  Wal?: (IToken)[];
  With?: IToken[];
  tableParam?: (TableParamCstNode)[];
  In?: (IToken)[];
  Volume?: IToken[];
  StringLiteral?: IToken[];
  identifier?: IdentifierCstNode[];
  dedupClause?: DedupClauseCstNode[];
  optionalReplicateTo: (OptionalReplicateToCstNode)[];
  Owned?: IToken[];
  stringOrIdentifier?: StringOrIdentifierCstNode[];
};

export interface CreateRemoteTableBodyCstNode extends CstNode {
  name: "createRemoteTableBody";
  children: CreateRemoteTableBodyCstChildren;
}

export type CreateRemoteTableBodyCstChildren = {
  Remote: IToken[];
  Table: (IToken)[];
  If?: IToken[];
  Not?: IToken[];
  Exists?: IToken[];
  stringOrQualifiedName: StringOrQualifiedNameCstNode[];
  From: IToken[];
  stringOrIdentifier: (StringOrIdentifierCstNode)[];
  StringLiteral: IToken[];
  optionalStoragePolicy: (OptionalStoragePolicyCstNode)[];
  Owned?: IToken[];
  By?: IToken[];
};

export interface ReplicateToClauseCstNode extends CstNode {
  name: "replicateToClause";
  children: ReplicateToClauseCstChildren;
}

export type ReplicateToClauseCstChildren = {
  Replicate: IToken[];
  To: IToken[];
  replicationDestinations: ReplicationDestinationsCstNode[];
};

export interface OptionalReplicateToCstNode extends CstNode {
  name: "optionalReplicateTo";
  children: OptionalReplicateToCstChildren;
}

export type OptionalReplicateToCstChildren = {
  replicateToClause?: ReplicateToClauseCstNode[];
};

export interface SetReplicationClauseCstNode extends CstNode {
  name: "setReplicationClause";
  children: SetReplicationClauseCstChildren;
}

export type SetReplicationClauseCstChildren = {
  Replication: IToken[];
  To: IToken[];
  replicationDestinations: ReplicationDestinationsCstNode[];
};

export interface ReplicationDestinationsCstNode extends CstNode {
  name: "replicationDestinations";
  children: ReplicationDestinationsCstChildren;
}

export type ReplicationDestinationsCstChildren = {
  None?: IToken[];
  LParen?: IToken[];
  stringOrIdentifier?: (StringOrIdentifierCstNode)[];
  Comma?: IToken[];
  RParen?: IToken[];
  Without?: IToken[];
  Ha?: IToken[];
};

export interface TableFormatKindCstNode extends CstNode {
  name: "tableFormatKind";
  children: TableFormatKindCstChildren;
}

export type TableFormatKindCstChildren = {
  Format: IToken[];
  Parquet?: IToken[];
  Native?: IToken[];
};

export interface OptionalTableFormatCstNode extends CstNode {
  name: "optionalTableFormat";
  children: OptionalTableFormatCstChildren;
}

export type OptionalTableFormatCstChildren = {
  tableFormatKind?: TableFormatKindCstNode[];
};

export interface BatchClauseCstNode extends CstNode {
  name: "batchClause";
  children: BatchClauseCstChildren;
}

export type BatchClauseCstChildren = {
  Batch: IToken[];
  NumberLiteral: IToken[];
  O3MaxLag?: IToken[];
  DurationLiteral?: IToken[];
  StringLiteral?: IToken[];
};

export interface DedupClauseCstNode extends CstNode {
  name: "dedupClause";
  children: DedupClauseCstChildren;
}

export type DedupClauseCstChildren = {
  dedupKeyword: DedupKeywordCstNode[];
  dedupModeKeys: DedupModeKeysCstNode[];
};

export interface DedupKeywordCstNode extends CstNode {
  name: "dedupKeyword";
  children: DedupKeywordCstChildren;
}

export type DedupKeywordCstChildren = {
  Dedup?: IToken[];
  Deduplicate?: IToken[];
};

export interface DedupModeKeysCstNode extends CstNode {
  name: "dedupModeKeys";
  children: DedupModeKeysCstChildren;
}

export type DedupModeKeysCstChildren = {
  Upsert?: IToken[];
  Skip?: IToken[];
  Keys: IToken[];
  LParen: IToken[];
  keyColumn: (KeyColumnCstNode)[];
  Comma?: IToken[];
  RParen: IToken[];
};

export interface KeyColumnCstNode extends CstNode {
  name: "keyColumn";
  children: KeyColumnCstChildren;
}

export type KeyColumnCstChildren = {
  identifier: IdentifierCstNode[];
};

export interface CreateUserStatementCstNode extends CstNode {
  name: "createUserStatement";
  children: CreateUserStatementCstChildren;
}

export type CreateUserStatementCstChildren = {
  User: IToken[];
  If?: IToken[];
  Not?: IToken[];
  Exists?: IToken[];
  qualifiedName: QualifiedNameCstNode[];
  With?: IToken[];
  No?: IToken[];
  Password?: (IToken)[];
  passwordValue?: PasswordValueCstNode[];
};

export interface CreateGroupStatementCstNode extends CstNode {
  name: "createGroupStatement";
  children: CreateGroupStatementCstChildren;
}

export type CreateGroupStatementCstChildren = {
  Group: IToken[];
  If?: IToken[];
  Not?: IToken[];
  Exists?: IToken[];
  qualifiedName: QualifiedNameCstNode[];
  With?: IToken[];
  External?: IToken[];
  Alias?: IToken[];
  stringOrIdentifier?: StringOrIdentifierCstNode[];
};

export interface CreateServiceAccountStatementCstNode extends CstNode {
  name: "createServiceAccountStatement";
  children: CreateServiceAccountStatementCstChildren;
}

export type CreateServiceAccountStatementCstChildren = {
  Service: IToken[];
  Account: IToken[];
  If?: IToken[];
  Not?: IToken[];
  Exists?: IToken[];
  qualifiedName: QualifiedNameCstNode[];
  With?: IToken[];
  Password?: (IToken)[];
  passwordValue?: PasswordValueCstNode[];
  No?: IToken[];
  Owned?: IToken[];
  By?: IToken[];
  stringOrIdentifier?: StringOrIdentifierCstNode[];
};

export interface CreateMaterializedViewBodyCstNode extends CstNode {
  name: "createMaterializedViewBody";
  children: CreateMaterializedViewBodyCstChildren;
}

export type CreateMaterializedViewBodyCstChildren = {
  Materialized: IToken[];
  View: IToken[];
  If?: IToken[];
  Not?: IToken[];
  Exists?: IToken[];
  stringOrQualifiedName: (StringOrQualifiedNameCstNode)[];
  With?: IToken[];
  Base?: IToken[];
  Refresh?: IToken[];
  materializedViewRefresh?: MaterializedViewRefreshCstNode[];
  materializedViewPeriod?: MaterializedViewPeriodCstNode[];
  As: IToken[];
  LParen?: (IToken)[];
  selectStatement?: (SelectStatementCstNode)[];
  RParen?: (IToken)[];
  implicitSelectStatement?: (ImplicitSelectStatementCstNode)[];
  Comma?: IToken[];
  indexDefinition?: IndexDefinitionCstNode[];
  Timestamp?: IToken[];
  columnRef?: ColumnRefCstNode[];
  materializedViewPartition?: MaterializedViewPartitionCstNode[];
  ttlClause?: TtlClauseCstNode[];
  optionalStoragePolicy: OptionalStoragePolicyCstNode[];
  optionalExpireRows: OptionalExpireRowsCstNode[];
  In?: IToken[];
  Volume?: IToken[];
  StringLiteral?: IToken[];
  identifier?: IdentifierCstNode[];
  optionalReplicateTo: (OptionalReplicateToCstNode)[];
  Owned?: IToken[];
  By?: IToken[];
  stringOrIdentifier?: StringOrIdentifierCstNode[];
};

export interface ExpireRowsClauseCstNode extends CstNode {
  name: "expireRowsClause";
  children: ExpireRowsClauseCstChildren;
}

export type ExpireRowsClauseCstChildren = {
  Expire: IToken[];
  Rows: IToken[];
  When?: IToken[];
  expression?: ExpressionCstNode[];
  Keep?: IToken[];
  Latest?: IToken[];
  On?: (IToken)[];
  keyColumn?: (KeyColumnCstNode)[];
  Partition?: (IToken)[];
  By?: (IToken)[];
  Comma?: (IToken)[];
  NumberLiteral?: IToken[];
  Highest?: IToken[];
  Lowest?: IToken[];
  Cleanup?: IToken[];
  Every?: IToken[];
  DurationLiteral?: IToken[];
};

export interface OptionalExpireRowsCstNode extends CstNode {
  name: "optionalExpireRows";
  children: OptionalExpireRowsCstChildren;
}

export type OptionalExpireRowsCstChildren = {
  expireRowsClause?: ExpireRowsClauseCstNode[];
};

export interface MaterializedViewRefreshCstNode extends CstNode {
  name: "materializedViewRefresh";
  children: MaterializedViewRefreshCstChildren;
}

export type MaterializedViewRefreshCstChildren = {
  Immediate?: IToken[];
  Manual?: IToken[];
  Incremental?: IToken[];
  Deferred?: (IToken)[];
  Every?: IToken[];
  intervalValue?: IntervalValueCstNode[];
  Start?: IToken[];
  stringOrIdentifier?: StringOrIdentifierCstNode[];
  Time?: IToken[];
  Zone?: IToken[];
  timeZoneValue?: TimeZoneValueCstNode[];
};

export interface MaterializedViewPeriodCstNode extends CstNode {
  name: "materializedViewPeriod";
  children: MaterializedViewPeriodCstChildren;
}

export type MaterializedViewPeriodCstChildren = {
  Period: IToken[];
  LParen: IToken[];
  Length?: IToken[];
  intervalValue?: (IntervalValueCstNode)[];
  Time?: IToken[];
  Zone?: IToken[];
  timeZoneValue?: TimeZoneValueCstNode[];
  Delay?: IToken[];
  Sample?: IToken[];
  By?: IToken[];
  Interval?: IToken[];
  RParen: IToken[];
};

export interface MaterializedViewPartitionCstNode extends CstNode {
  name: "materializedViewPartition";
  children: MaterializedViewPartitionCstChildren;
}

export type MaterializedViewPartitionCstChildren = {
  Partition: IToken[];
  By: IToken[];
  partitionPeriod: PartitionPeriodCstNode[];
};

export interface TtlClauseCstNode extends CstNode {
  name: "ttlClause";
  children: TtlClauseCstChildren;
}

export type TtlClauseCstChildren = {
  Ttl: IToken[];
  DurationLiteral?: IToken[];
  NumberLiteral?: IToken[];
  storagePolicyTimeUnit?: StoragePolicyTimeUnitCstNode[];
  Identifier?: IToken[];
};

export interface ColumnDefinitionCstNode extends CstNode {
  name: "columnDefinition";
  children: ColumnDefinitionCstChildren;
}

export type ColumnDefinitionCstChildren = {
  identifier?: IdentifierCstNode[];
  keywordName?: (IToken)[];
  doublePrecisionType?: DoublePrecisionTypeCstNode[];
  dataType?: DataTypeCstNode[];
  Capacity?: IToken[];
  NumberLiteral?: IToken[];
  Cache?: IToken[];
  Nocache?: IToken[];
  Index?: IToken[];
  indexTypeOptions?: IndexTypeOptionsCstNode[];
  parquetConfig?: ParquetConfigCstNode[];
  columnNullModifier: ColumnNullModifierCstNode[];
};

export interface ColumnNullModifierCstNode extends CstNode {
  name: "columnNullModifier";
  children: ColumnNullModifierCstChildren;
}

export type ColumnNullModifierCstChildren = {
  Precision?: IToken[];
  Not?: IToken[];
  Null?: IToken[];
};

export interface ParquetConfigCstNode extends CstNode {
  name: "parquetConfig";
  children: ParquetConfigCstChildren;
}

export type ParquetConfigCstChildren = {
  Parquet: IToken[];
  LParen: (IToken)[];
  BloomFilter?: (IToken)[];
  parquetEncoding?: ParquetEncodingCstNode[];
  Comma?: (IToken)[];
  parquetCompression?: ParquetCompressionCstNode[];
  NumberLiteral?: IToken[];
  RParen: (IToken)[];
};

export interface ParquetEncodingCstNode extends CstNode {
  name: "parquetEncoding";
  children: ParquetEncodingCstChildren;
}

export type ParquetEncodingCstChildren = {
  Plain?: IToken[];
  RleDictionary?: IToken[];
  DeltaBinaryPacked?: IToken[];
  DeltaLengthByteArray?: IToken[];
  ByteStreamSplit?: IToken[];
  Default?: IToken[];
};

export interface ParquetCompressionCstNode extends CstNode {
  name: "parquetCompression";
  children: ParquetCompressionCstChildren;
}

export type ParquetCompressionCstChildren = {
  Uncompressed?: IToken[];
  Snappy?: IToken[];
  Gzip?: IToken[];
  Brotli?: IToken[];
  Zstd?: IToken[];
  Lz4Raw?: IToken[];
  Default?: IToken[];
};

export interface OptionalStoragePolicyCstNode extends CstNode {
  name: "optionalStoragePolicy";
  children: OptionalStoragePolicyCstChildren;
}

export type OptionalStoragePolicyCstChildren = {
  storagePolicy?: StoragePolicyCstNode[];
};

export interface StoragePolicyCstNode extends CstNode {
  name: "storagePolicy";
  children: StoragePolicyCstChildren;
}

export type StoragePolicyCstChildren = {
  Storage: IToken[];
  Policy: IToken[];
  LParen: IToken[];
  storagePolicyClause?: (StoragePolicyClauseCstNode)[];
  Comma?: IToken[];
  RParen: IToken[];
};

export interface StoragePolicyClauseCstNode extends CstNode {
  name: "storagePolicyClause";
  children: StoragePolicyClauseCstChildren;
}

export type StoragePolicyClauseCstChildren = {
  To?: IToken[];
  Parquet?: IToken[];
  Remote?: (IToken)[];
  storagePolicyTtl?: (StoragePolicyTtlCstNode)[];
  Drop?: IToken[];
  Local?: IToken[];
};

export interface StoragePolicyTtlCstNode extends CstNode {
  name: "storagePolicyTtl";
  children: StoragePolicyTtlCstChildren;
}

export type StoragePolicyTtlCstChildren = {
  DurationLiteral?: IToken[];
  NumberLiteral?: IToken[];
  storagePolicyTimeUnit?: StoragePolicyTimeUnitCstNode[];
};

export interface StoragePolicyTimeUnitCstNode extends CstNode {
  name: "storagePolicyTimeUnit";
  children: StoragePolicyTimeUnitCstChildren;
}

export type StoragePolicyTimeUnitCstChildren = {
  Hours?: IToken[];
  Days?: IToken[];
  Weeks?: IToken[];
  Months?: IToken[];
  Years?: IToken[];
  Hour?: IToken[];
  Day?: IToken[];
  Week?: IToken[];
  Month?: IToken[];
  Year?: IToken[];
};

export interface CastDefinitionCstNode extends CstNode {
  name: "castDefinition";
  children: CastDefinitionCstChildren;
}

export type CastDefinitionCstChildren = {
  Cast: IToken[];
  LParen: IToken[];
  columnRef: ColumnRefCstNode[];
  As: IToken[];
  doublePrecisionType?: DoublePrecisionTypeCstNode[];
  dataType?: DataTypeCstNode[];
  Capacity?: IToken[];
  NumberLiteral?: IToken[];
  Cache?: IToken[];
  Nocache?: IToken[];
  RParen: IToken[];
};

export interface IndexTypeOptionsCstNode extends CstNode {
  name: "indexTypeOptions";
  children: IndexTypeOptionsCstChildren;
}

export type IndexTypeOptionsCstChildren = {
  Type?: IToken[];
  Posting?: IToken[];
  Delta?: IToken[];
  Ef?: IToken[];
  PostingDelta?: IToken[];
  PostingEf?: IToken[];
  Bitmap?: IToken[];
  None?: IToken[];
  Include?: IToken[];
  LParen?: IToken[];
  identifier?: (IdentifierCstNode)[];
  Comma?: IToken[];
  RParen?: IToken[];
  Capacity?: IToken[];
  NumberLiteral?: IToken[];
};

export interface IndexDefinitionCstNode extends CstNode {
  name: "indexDefinition";
  children: IndexDefinitionCstChildren;
}

export type IndexDefinitionCstChildren = {
  Index: IToken[];
  LParen: IToken[];
  columnRef: ColumnRefCstNode[];
  indexTypeOptions: IndexTypeOptionsCstNode[];
  RParen: IToken[];
};

export interface TableParamNameCstNode extends CstNode {
  name: "tableParamName";
  children: TableParamNameCstChildren;
}

export type TableParamNameCstChildren = {
  identifier: IdentifierCstNode[];
};

export interface TableParamCstNode extends CstNode {
  name: "tableParam";
  children: TableParamCstChildren;
}

export type TableParamCstChildren = {
  tableParamName: TableParamNameCstNode[];
  Equals?: IToken[];
  expression?: ExpressionCstNode[];
};

export interface CreateLiveViewBodyCstNode extends CstNode {
  name: "createLiveViewBody";
  children: CreateLiveViewBodyCstChildren;
}

export type CreateLiveViewBodyCstChildren = {
  Live: IToken[];
  View: IToken[];
  If?: IToken[];
  Not?: IToken[];
  Exists?: IToken[];
  stringOrQualifiedName: StringOrQualifiedNameCstNode[];
  Flush: IToken[];
  Every: IToken[];
  DurationLiteral: (IToken)[];
  In?: IToken[];
  Memory?: IToken[];
  Partition?: IToken[];
  By?: (IToken)[];
  partitionPeriod?: PartitionPeriodCstNode[];
  Start?: IToken[];
  From?: IToken[];
  Beginning?: IToken[];
  StringLiteral?: IToken[];
  Now?: IToken[];
  As: IToken[];
  LParen?: IToken[];
  selectStatement?: (SelectStatementCstNode)[];
  RParen?: IToken[];
  Owned?: IToken[];
  stringOrIdentifier?: StringOrIdentifierCstNode[];
};

export interface DropLiveViewStatementCstNode extends CstNode {
  name: "dropLiveViewStatement";
  children: DropLiveViewStatementCstChildren;
}

export type DropLiveViewStatementCstChildren = {
  Live: IToken[];
  View: IToken[];
  If?: IToken[];
  Exists?: IToken[];
  stringOrQualifiedName: StringOrQualifiedNameCstNode[];
};

export interface AlterLiveViewStatementCstNode extends CstNode {
  name: "alterLiveViewStatement";
  children: AlterLiveViewStatementCstChildren;
}

export type AlterLiveViewStatementCstChildren = {
  Live: IToken[];
  View: IToken[];
  tableName: TableNameCstNode[];
  Resume?: IToken[];
  Wal?: (IToken)[];
  From?: IToken[];
  Txn?: IToken[];
  Transaction?: IToken[];
  NumberLiteral?: (IToken)[];
  Suspend?: IToken[];
  With?: IToken[];
  StringLiteral?: (IToken)[];
  Comma?: IToken[];
};

export interface AnchorClauseCstNode extends CstNode {
  name: "anchorClause";
  children: AnchorClauseCstChildren;
}

export type AnchorClauseCstChildren = {
  Anchor: IToken[];
  Expression?: IToken[];
  expression?: ExpressionCstNode[];
  Daily?: IToken[];
  StringLiteral?: (IToken)[];
};

export interface PartitionPeriodCstNode extends CstNode {
  name: "partitionPeriod";
  children: PartitionPeriodCstChildren;
}

export type PartitionPeriodCstChildren = {
  None?: IToken[];
  Hour?: IToken[];
  Day?: IToken[];
  Week?: IToken[];
  Month?: IToken[];
  Year?: IToken[];
};

export interface TimeUnitCstNode extends CstNode {
  name: "timeUnit";
  children: TimeUnitCstChildren;
}

export type TimeUnitCstChildren = {
  Hours?: IToken[];
  Days?: IToken[];
  Weeks?: IToken[];
  Months?: IToken[];
  Years?: IToken[];
  Hour?: IToken[];
  Day?: IToken[];
  Week?: IToken[];
  Month?: IToken[];
  Year?: IToken[];
  Minute?: IToken[];
  Minutes?: IToken[];
  Second?: IToken[];
  Seconds?: IToken[];
  Millisecond?: IToken[];
  Milliseconds?: IToken[];
  Microsecond?: IToken[];
  Microseconds?: IToken[];
  Nanosecond?: IToken[];
  Nanoseconds?: IToken[];
};

export interface AlterStatementCstNode extends CstNode {
  name: "alterStatement";
  children: AlterStatementCstChildren;
}

export type AlterStatementCstChildren = {
  Alter: IToken[];
  alterTableStatement?: AlterTableStatementCstNode[];
  alterMaterializedViewStatement?: AlterMaterializedViewStatementCstNode[];
  alterLiveViewStatement?: AlterLiveViewStatementCstNode[];
  alterViewStatement?: AlterViewStatementCstNode[];
  alterUserStatement?: AlterUserStatementCstNode[];
  alterServiceAccountStatement?: AlterServiceAccountStatementCstNode[];
  alterGroupStatement?: AlterGroupStatementCstNode[];
  alterResourceGroupStatement?: AlterResourceGroupStatementCstNode[];
};

export interface AlterGroupStatementCstNode extends CstNode {
  name: "alterGroupStatement";
  children: AlterGroupStatementCstChildren;
}

export type AlterGroupStatementCstChildren = {
  Group: IToken[];
  qualifiedName: QualifiedNameCstNode[];
  With?: IToken[];
  External?: (IToken)[];
  Alias?: (IToken)[];
  stringOrIdentifier?: (StringOrIdentifierCstNode)[];
  Drop?: IToken[];
  Set?: IToken[];
  Memory?: IToken[];
  Limit?: IToken[];
  memoryLimit?: MemoryLimitCstNode[];
  principalResourceGroupAction?: PrincipalResourceGroupActionCstNode[];
};

export interface AlterViewStatementCstNode extends CstNode {
  name: "alterViewStatement";
  children: AlterViewStatementCstChildren;
}

export type AlterViewStatementCstChildren = {
  View: IToken[];
  stringOrQualifiedName: StringOrQualifiedNameCstNode[];
  As: IToken[];
  LParen?: (IToken)[];
  selectStatement?: (SelectStatementCstNode)[];
  RParen?: (IToken)[];
  implicitSelectStatement?: (ImplicitSelectStatementCstNode)[];
};

export interface AlterUserStatementCstNode extends CstNode {
  name: "alterUserStatement";
  children: AlterUserStatementCstChildren;
}

export type AlterUserStatementCstChildren = {
  User: IToken[];
  qualifiedName: QualifiedNameCstNode[];
  alterUserAction: AlterUserActionCstNode[];
};

export interface AlterServiceAccountStatementCstNode extends CstNode {
  name: "alterServiceAccountStatement";
  children: AlterServiceAccountStatementCstChildren;
}

export type AlterServiceAccountStatementCstChildren = {
  Service: IToken[];
  Account: IToken[];
  qualifiedName: QualifiedNameCstNode[];
  alterUserAction: AlterUserActionCstNode[];
};

export interface AlterUserActionCstNode extends CstNode {
  name: "alterUserAction";
  children: AlterUserActionCstChildren;
}

export type AlterUserActionCstChildren = {
  principalResourceGroupAction?: PrincipalResourceGroupActionCstNode[];
  Enable?: IToken[];
  Disable?: IToken[];
  Set?: IToken[];
  Memory?: IToken[];
  Limit?: IToken[];
  memoryLimit?: MemoryLimitCstNode[];
  With?: (IToken)[];
  No?: IToken[];
  Password?: (IToken)[];
  passwordValue?: PasswordValueCstNode[];
  Create?: IToken[];
  Token?: (IToken)[];
  Type?: (IToken)[];
  Jwk?: (IToken)[];
  Public?: IToken[];
  Key?: IToken[];
  Identifier?: (IToken)[];
  StringLiteral?: (IToken)[];
  Rest?: (IToken)[];
  Ttl?: IToken[];
  DurationLiteral?: IToken[];
  Refresh?: IToken[];
  Transient?: IToken[];
  Drop?: IToken[];
};

export interface MemoryLimitCstNode extends CstNode {
  name: "memoryLimit";
  children: MemoryLimitCstChildren;
}

export type MemoryLimitCstChildren = {
  StringLiteral?: IToken[];
  Unlimited?: IToken[];
  DurationLiteral?: IToken[];
  NumberLiteral?: IToken[];
  Identifier?: IToken[];
};

export interface AlterTableStatementCstNode extends CstNode {
  name: "alterTableStatement";
  children: AlterTableStatementCstChildren;
}

export type AlterTableStatementCstChildren = {
  Table: IToken[];
  tableNameOrString: TableNameOrStringCstNode[];
  alterTableAction: AlterTableActionCstNode[];
};

export interface AlterTableActionCstNode extends CstNode {
  name: "alterTableAction";
  children: AlterTableActionCstChildren;
}

export type AlterTableActionCstChildren = {
  Add?: (IToken)[];
  alterTableAddColumns?: AlterTableAddColumnsCstNode[];
  Drop?: (IToken)[];
  Column?: (IToken)[];
  columnRef?: (ColumnRefCstNode)[];
  Comma?: (IToken)[];
  Partition?: (IToken)[];
  List?: (IToken)[];
  StringLiteral?: (IToken)[];
  Where?: (IToken)[];
  expression?: (ExpressionCstNode)[];
  Storage?: (IToken)[];
  Policy?: (IToken)[];
  Rename?: IToken[];
  To?: (IToken)[];
  identifier?: (IdentifierCstNode)[];
  Alter?: IToken[];
  Type?: (IToken)[];
  dataType?: DataTypeCstNode[];
  Capacity?: (IToken)[];
  NumberLiteral?: (IToken)[];
  Cache?: (IToken)[];
  Nocache?: (IToken)[];
  alterColumnTypeIndex?: AlterColumnTypeIndexCstNode[];
  columnNullModifier?: ColumnNullModifierCstNode[];
  Index?: (IToken)[];
  indexTypeOptions?: IndexTypeOptionsCstNode[];
  Symbol?: IToken[];
  Set?: (IToken)[];
  parquetConfig?: ParquetConfigCstNode[];
  Attach?: IToken[];
  Detach?: IToken[];
  Squash?: IToken[];
  Partitions?: IToken[];
  alterTableForceAction?: AlterTableForceActionCstNode[];
  alterTableCompactAction?: AlterTableCompactActionCstNode[];
  Param?: IToken[];
  tableParam?: (TableParamCstNode)[];
  Ttl?: IToken[];
  DurationLiteral?: IToken[];
  timeUnit?: TimeUnitCstNode[];
  Bypass?: IToken[];
  Wal?: (IToken)[];
  storagePolicy?: StoragePolicyCstNode[];
  tableFormatKind?: TableFormatKindCstNode[];
  setReplicationClause?: SetReplicationClauseCstNode[];
  dedupKeyword?: DedupKeywordCstNode[];
  Disable?: (IToken)[];
  Enable?: (IToken)[];
  dedupModeKeys?: DedupModeKeysCstNode[];
  Suspend?: IToken[];
  With?: IToken[];
  resumeRemoteAction?: ResumeRemoteActionCstNode[];
  Resume?: IToken[];
  From?: IToken[];
  Txn?: IToken[];
  Transaction?: IToken[];
  Rebase?: IToken[];
  Into?: IToken[];
  Convert?: IToken[];
  convertPartitionTarget?: ConvertPartitionTargetCstNode[];
};

export interface AlterTableAddColumnsCstNode extends CstNode {
  name: "alterTableAddColumns";
  children: AlterTableAddColumnsCstChildren;
}

export type AlterTableAddColumnsCstChildren = {
  Column?: IToken[];
  addColumnItem: (AddColumnItemCstNode)[];
  Comma?: IToken[];
  Owned?: IToken[];
  By?: IToken[];
  stringOrIdentifier?: StringOrIdentifierCstNode[];
};

export interface AddColumnItemCstNode extends CstNode {
  name: "addColumnItem";
  children: AddColumnItemCstChildren;
}

export type AddColumnItemCstChildren = {
  If?: IToken[];
  Not?: IToken[];
  Exists?: IToken[];
  columnDefinition: ColumnDefinitionCstNode[];
};

export interface AlterColumnTypeIndexCstNode extends CstNode {
  name: "alterColumnTypeIndex";
  children: AlterColumnTypeIndexCstChildren;
}

export type AlterColumnTypeIndexCstChildren = {
  Index?: IToken[];
  indexTypeOptions?: IndexTypeOptionsCstNode[];
};

export interface AlterTableForceActionCstNode extends CstNode {
  name: "alterTableForceAction";
  children: AlterTableForceActionCstChildren;
}

export type AlterTableForceActionCstChildren = {
  Force: IToken[];
  Drop?: IToken[];
  Partition?: (IToken)[];
  List?: (IToken)[];
  StringLiteral?: (IToken)[];
  Comma?: (IToken)[];
  Reindex?: IToken[];
  Parquet?: IToken[];
  Column?: IToken[];
  identifier?: IdentifierCstNode[];
};

export interface AlterTableCompactActionCstNode extends CstNode {
  name: "alterTableCompactAction";
  children: AlterTableCompactActionCstChildren;
}

export type AlterTableCompactActionCstChildren = {
  Compact: IToken[];
  Cancel?: IToken[];
  Base?: IToken[];
  Residual?: IToken[];
  Partition?: IToken[];
  List?: IToken[];
  compactPartitionName?: (CompactPartitionNameCstNode)[];
  Comma?: IToken[];
  Where?: IToken[];
  expression?: ExpressionCstNode[];
};

export interface CompactPartitionNameCstNode extends CstNode {
  name: "compactPartitionName";
  children: CompactPartitionNameCstChildren;
}

export type CompactPartitionNameCstChildren = {
  StringLiteral?: IToken[];
  QuotedIdentifier?: IToken[];
  NumberLiteral?: IToken[];
};

export interface ConvertPartitionTargetCstNode extends CstNode {
  name: "convertPartitionTarget";
  children: ConvertPartitionTargetCstChildren;
}

export type ConvertPartitionTargetCstChildren = {
  List?: (IToken)[];
  StringLiteral?: (IToken)[];
  Comma?: (IToken)[];
  To: IToken[];
  Table?: IToken[];
  identifier?: IdentifierCstNode[];
  Where?: IToken[];
  expression?: ExpressionCstNode[];
  With?: IToken[];
  LParen?: IToken[];
  tableParam?: (TableParamCstNode)[];
  RParen?: IToken[];
};

export interface AlterMaterializedViewStatementCstNode extends CstNode {
  name: "alterMaterializedViewStatement";
  children: AlterMaterializedViewStatementCstChildren;
}

export type AlterMaterializedViewStatementCstChildren = {
  Materialized: IToken[];
  View: IToken[];
  tableName: TableNameCstNode[];
  alterMaterializedViewAction: AlterMaterializedViewActionCstNode[];
};

export interface SuspendWalWithCstNode extends CstNode {
  name: "suspendWalWith";
  children: SuspendWalWithCstChildren;
}

export type SuspendWalWithCstChildren = {
  With: IToken[];
  NumberLiteral?: IToken[];
  StringLiteral: (IToken)[];
  Comma: IToken[];
};

export interface AlterMaterializedViewActionCstNode extends CstNode {
  name: "alterMaterializedViewAction";
  children: AlterMaterializedViewActionCstChildren;
}

export type AlterMaterializedViewActionCstChildren = {
  Alter?: IToken[];
  Column?: IToken[];
  columnRef?: ColumnRefCstNode[];
  Add?: IToken[];
  Index?: (IToken)[];
  indexTypeOptions?: IndexTypeOptionsCstNode[];
  Drop?: (IToken)[];
  Symbol?: IToken[];
  Capacity?: IToken[];
  NumberLiteral?: (IToken)[];
  Set?: IToken[];
  Ttl?: IToken[];
  DurationLiteral?: (IToken)[];
  timeUnit?: (TimeUnitCstNode)[];
  Refresh?: IToken[];
  Limit?: IToken[];
  materializedViewRefresh?: MaterializedViewRefreshCstNode[];
  materializedViewPeriod?: MaterializedViewPeriodCstNode[];
  storagePolicy?: StoragePolicyCstNode[];
  expireRowsClause?: ExpireRowsClauseCstNode[];
  setReplicationClause?: SetReplicationClauseCstNode[];
  Resume?: IToken[];
  Wal?: (IToken)[];
  From?: IToken[];
  Transaction?: IToken[];
  Txn?: IToken[];
  Suspend?: IToken[];
  suspendWalWith?: SuspendWalWithCstNode[];
  Rebase?: IToken[];
  Into?: IToken[];
  StringLiteral?: IToken[];
  Expire?: IToken[];
  Rows?: IToken[];
  Storage?: (IToken)[];
  Policy?: (IToken)[];
  Enable?: IToken[];
  Disable?: IToken[];
};

export interface DropStatementCstNode extends CstNode {
  name: "dropStatement";
  children: DropStatementCstChildren;
}

export type DropStatementCstChildren = {
  Drop: IToken[];
  dropTableStatement?: DropTableStatementCstNode[];
  dropMaterializedViewStatement?: DropMaterializedViewStatementCstNode[];
  dropLiveViewStatement?: DropLiveViewStatementCstNode[];
  dropViewStatement?: DropViewStatementCstNode[];
  dropUserStatement?: DropUserStatementCstNode[];
  dropGroupStatement?: DropGroupStatementCstNode[];
  dropServiceAccountStatement?: DropServiceAccountStatementCstNode[];
  dropResourceGroupStatement?: DropResourceGroupStatementCstNode[];
};

export interface CreateResourceGroupStatementCstNode extends CstNode {
  name: "createResourceGroupStatement";
  children: CreateResourceGroupStatementCstChildren;
}

export type CreateResourceGroupStatementCstChildren = {
  Resource: IToken[];
  Group: IToken[];
  If?: IToken[];
  Not?: IToken[];
  Exists?: IToken[];
  qualifiedName: QualifiedNameCstNode[];
  With?: IToken[];
  resourceGroupPolicy?: ResourceGroupPolicyCstNode[];
};

export interface AlterResourceGroupStatementCstNode extends CstNode {
  name: "alterResourceGroupStatement";
  children: AlterResourceGroupStatementCstChildren;
}

export type AlterResourceGroupStatementCstChildren = {
  Resource: IToken[];
  Group: IToken[];
  qualifiedName: (QualifiedNameCstNode)[];
  Set?: IToken[];
  Reset?: IToken[];
  resourceGroupPolicy?: ResourceGroupPolicyCstNode[];
  Rename?: IToken[];
  To?: IToken[];
};

export interface DropResourceGroupStatementCstNode extends CstNode {
  name: "dropResourceGroupStatement";
  children: DropResourceGroupStatementCstChildren;
}

export type DropResourceGroupStatementCstChildren = {
  Resource: IToken[];
  Group: IToken[];
  If?: IToken[];
  Exists?: IToken[];
  qualifiedName: QualifiedNameCstNode[];
};

export interface ResourceGroupPolicyCstNode extends CstNode {
  name: "resourceGroupPolicy";
  children: ResourceGroupPolicyCstChildren;
}

export type ResourceGroupPolicyCstChildren = {
  LParen: IToken[];
  resourceGroupOption?: ResourceGroupOptionCstNode[];
  Comma?: IToken[];
  RParen: IToken[];
};

export interface ResourceGroupOptionCstNode extends CstNode {
  name: "resourceGroupOption";
  children: ResourceGroupOptionCstChildren;
}

export type ResourceGroupOptionCstChildren = {
  MemoryLimit?: IToken[];
  CpuWeight?: IToken[];
  MaxActiveQueries?: IToken[];
  MaxQueuedQueries?: IToken[];
  QueueTimeout?: IToken[];
  Equals?: IToken[];
  Minus?: IToken[];
  memoryLimit?: MemoryLimitCstNode[];
};

export interface PrincipalResourceGroupActionCstNode extends CstNode {
  name: "principalResourceGroupAction";
  children: PrincipalResourceGroupActionCstChildren;
}

export type PrincipalResourceGroupActionCstChildren = {
  Set?: IToken[];
  Resource?: (IToken)[];
  Group?: (IToken)[];
  qualifiedName?: QualifiedNameCstNode[];
  Mapping?: IToken[];
  Priority?: IToken[];
  NumberLiteral?: IToken[];
  Unset?: IToken[];
};

export interface DropViewStatementCstNode extends CstNode {
  name: "dropViewStatement";
  children: DropViewStatementCstChildren;
}

export type DropViewStatementCstChildren = {
  View: IToken[];
  If?: IToken[];
  Exists?: IToken[];
  stringOrQualifiedName: StringOrQualifiedNameCstNode[];
};

export interface DropTableStatementCstNode extends CstNode {
  name: "dropTableStatement";
  children: DropTableStatementCstChildren;
}

export type DropTableStatementCstChildren = {
  All?: IToken[];
  Tables?: IToken[];
  Table?: IToken[];
  If?: IToken[];
  Exists?: IToken[];
  tableName?: TableNameCstNode[];
};

export interface DropMaterializedViewStatementCstNode extends CstNode {
  name: "dropMaterializedViewStatement";
  children: DropMaterializedViewStatementCstChildren;
}

export type DropMaterializedViewStatementCstChildren = {
  Materialized: IToken[];
  View: IToken[];
  If?: IToken[];
  Exists?: IToken[];
  stringOrQualifiedName: StringOrQualifiedNameCstNode[];
};

export interface DropUserStatementCstNode extends CstNode {
  name: "dropUserStatement";
  children: DropUserStatementCstChildren;
}

export type DropUserStatementCstChildren = {
  User: IToken[];
  If?: IToken[];
  Exists?: IToken[];
  qualifiedName: QualifiedNameCstNode[];
};

export interface DropGroupStatementCstNode extends CstNode {
  name: "dropGroupStatement";
  children: DropGroupStatementCstChildren;
}

export type DropGroupStatementCstChildren = {
  Group: IToken[];
  If?: IToken[];
  Exists?: IToken[];
  qualifiedName: QualifiedNameCstNode[];
};

export interface DropServiceAccountStatementCstNode extends CstNode {
  name: "dropServiceAccountStatement";
  children: DropServiceAccountStatementCstChildren;
}

export type DropServiceAccountStatementCstChildren = {
  Service: IToken[];
  Account: IToken[];
  If?: IToken[];
  Exists?: IToken[];
  qualifiedName: QualifiedNameCstNode[];
};

export interface TruncateTableStatementCstNode extends CstNode {
  name: "truncateTableStatement";
  children: TruncateTableStatementCstChildren;
}

export type TruncateTableStatementCstChildren = {
  Truncate: IToken[];
  Table: IToken[];
  If?: IToken[];
  Exists?: IToken[];
  Only?: IToken[];
  tableName: (TableNameCstNode)[];
  Comma?: IToken[];
  Keep?: IToken[];
  Symbol?: IToken[];
  Maps?: IToken[];
};

export interface RenameTableStatementCstNode extends CstNode {
  name: "renameTableStatement";
  children: RenameTableStatementCstChildren;
}

export type RenameTableStatementCstChildren = {
  Rename: IToken[];
  Table: IToken[];
  tableNameOrString: (TableNameOrStringCstNode)[];
  To: IToken[];
};

export interface AddUserStatementCstNode extends CstNode {
  name: "addUserStatement";
  children: AddUserStatementCstChildren;
}

export type AddUserStatementCstChildren = {
  Add: IToken[];
  User: IToken[];
  qualifiedName: (QualifiedNameCstNode)[];
  To: IToken[];
  Comma?: IToken[];
};

export interface RemoveUserStatementCstNode extends CstNode {
  name: "removeUserStatement";
  children: RemoveUserStatementCstChildren;
}

export type RemoveUserStatementCstChildren = {
  Remove: IToken[];
  User: IToken[];
  qualifiedName: (QualifiedNameCstNode)[];
  From: IToken[];
  Comma?: IToken[];
};

export interface AssumeServiceAccountStatementCstNode extends CstNode {
  name: "assumeServiceAccountStatement";
  children: AssumeServiceAccountStatementCstChildren;
}

export type AssumeServiceAccountStatementCstChildren = {
  Assume: IToken[];
  Service: IToken[];
  Account: IToken[];
  qualifiedName: QualifiedNameCstNode[];
};

export interface ExitServiceAccountStatementCstNode extends CstNode {
  name: "exitServiceAccountStatement";
  children: ExitServiceAccountStatementCstChildren;
}

export type ExitServiceAccountStatementCstChildren = {
  Exit: IToken[];
  Service: IToken[];
  Account: IToken[];
  qualifiedName?: QualifiedNameCstNode[];
};

export interface CancelQueryStatementCstNode extends CstNode {
  name: "cancelQueryStatement";
  children: CancelQueryStatementCstChildren;
}

export type CancelQueryStatementCstChildren = {
  Cancel: IToken[];
  Query: IToken[];
  NumberLiteral?: IToken[];
  Identifier?: IToken[];
  StringLiteral?: IToken[];
};

export interface ShowCreateDatabaseCategoryCstNode extends CstNode {
  name: "showCreateDatabaseCategory";
  children: ShowCreateDatabaseCategoryCstChildren;
}

export type ShowCreateDatabaseCategoryCstChildren = {
  All?: IToken[];
  identifier?: IdentifierCstNode[];
};

export interface ShowStatementCstNode extends CstNode {
  name: "showStatement";
  children: ShowStatementCstChildren;
}

export type ShowStatementCstChildren = {
  Show: IToken[];
  Tables?: IToken[];
  Columns?: IToken[];
  From?: (IToken)[];
  qualifiedName?: (QualifiedNameCstNode)[];
  Partitions?: IToken[];
  Create?: IToken[];
  Table?: IToken[];
  View?: (IToken)[];
  Materialized?: IToken[];
  Live?: IToken[];
  tableName?: TableNameCstNode[];
  Database?: IToken[];
  Include?: IToken[];
  Exclude?: IToken[];
  All?: IToken[];
  LParen?: IToken[];
  showCreateDatabaseCategory?: (ShowCreateDatabaseCategoryCstNode)[];
  Comma?: IToken[];
  RParen?: IToken[];
  User?: IToken[];
  Users?: IToken[];
  Groups?: IToken[];
  Service?: IToken[];
  Account?: IToken[];
  Accounts?: IToken[];
  Permissions?: IToken[];
  ServerVersion?: IToken[];
  Transaction?: IToken[];
  Isolation?: IToken[];
  Level?: IToken[];
  TransactionIsolation?: IToken[];
  MaxIdentifierLength?: IToken[];
  StandardConformingStrings?: IToken[];
  SearchPath?: IToken[];
  Datestyle?: IToken[];
  Time?: IToken[];
  Zone?: IToken[];
  ServerVersionNum?: IToken[];
  DefaultTransactionReadOnly?: IToken[];
  Parameters?: IToken[];
};

export interface ExplainStatementCstNode extends CstNode {
  name: "explainStatement";
  children: ExplainStatementCstChildren;
}

export type ExplainStatementCstChildren = {
  Explain: IToken[];
  LParen?: IToken[];
  Format?: IToken[];
  Identifier?: IToken[];
  Text?: IToken[];
  RParen?: IToken[];
  statement: StatementCstNode[];
};

export interface CopyStatementCstNode extends CstNode {
  name: "copyStatement";
  children: CopyStatementCstChildren;
}

export type CopyStatementCstChildren = {
  Copy: IToken[];
  copyCancel?: CopyCancelCstNode[];
  copyPermissions?: CopyPermissionsCstNode[];
  copyFrom?: CopyFromCstNode[];
  copyTo?: CopyToCstNode[];
};

export interface CopyCancelCstNode extends CstNode {
  name: "copyCancel";
  children: CopyCancelCstChildren;
}

export type CopyCancelCstChildren = {
  NumberLiteral?: IToken[];
  Identifier?: IToken[];
  StringLiteral?: IToken[];
  Cancel: IToken[];
};

export interface CopyPermissionsCstNode extends CstNode {
  name: "copyPermissions";
  children: CopyPermissionsCstChildren;
}

export type CopyPermissionsCstChildren = {
  Permissions: IToken[];
  From: IToken[];
  identifier: (IdentifierCstNode)[];
  To: IToken[];
};

export interface CopyFromCstNode extends CstNode {
  name: "copyFrom";
  children: CopyFromCstChildren;
}

export type CopyFromCstChildren = {
  tableName: TableNameCstNode[];
  From: IToken[];
  stringOrIdentifier: StringOrIdentifierCstNode[];
  copyOptions?: CopyOptionsCstNode[];
};

export interface CopyToCstNode extends CstNode {
  name: "copyTo";
  children: CopyToCstChildren;
}

export type CopyToCstChildren = {
  LParen?: IToken[];
  selectStatement?: SelectStatementCstNode[];
  implicitSelectStatement?: ImplicitSelectStatementCstNode[];
  RParen?: IToken[];
  tableName?: TableNameCstNode[];
  To: IToken[];
  stringOrIdentifier: StringOrIdentifierCstNode[];
  copyOptions?: CopyOptionsCstNode[];
};

export interface CopyOptionsCstNode extends CstNode {
  name: "copyOptions";
  children: CopyOptionsCstChildren;
}

export type CopyOptionsCstChildren = {
  With: IToken[];
  copyOption: CopyOptionCstNode[];
};

export interface CopyOptionCstNode extends CstNode {
  name: "copyOption";
  children: CopyOptionCstChildren;
}

export type CopyOptionCstChildren = {
  Header?: IToken[];
  booleanLiteral?: (BooleanLiteralCstNode)[];
  Timestamp?: IToken[];
  stringOrIdentifier?: (StringOrIdentifierCstNode)[];
  Delimiter?: IToken[];
  Format?: IToken[];
  StringLiteral?: (IToken)[];
  identifier?: IdentifierCstNode[];
  Partition?: IToken[];
  By?: IToken[];
  PartitionBy?: IToken[];
  partitionPeriod?: PartitionPeriodCstNode[];
  On?: IToken[];
  Error?: IToken[];
  SkipRow?: IToken[];
  SkipColumn?: IToken[];
  Abort?: IToken[];
  CompressionCodec?: IToken[];
  Uncompressed?: IToken[];
  Snappy?: IToken[];
  Gzip?: IToken[];
  Lz4?: IToken[];
  Zstd?: IToken[];
  Lz4Raw?: IToken[];
  Brotli?: IToken[];
  Lzo?: IToken[];
  Default?: IToken[];
  CompressionLevel?: IToken[];
  expression?: (ExpressionCstNode)[];
  RowGroupSize?: IToken[];
  DataPageSize?: IToken[];
  StatisticsEnabled?: IToken[];
  ParquetVersion?: IToken[];
  NumberLiteral?: IToken[];
  RawArrayEncoding?: IToken[];
  BloomFilterColumns?: IToken[];
  BloomFilterFpp?: IToken[];
};

export interface CheckpointStatementCstNode extends CstNode {
  name: "checkpointStatement";
  children: CheckpointStatementCstChildren;
}

export type CheckpointStatementCstChildren = {
  Checkpoint: IToken[];
  Create?: IToken[];
  Release?: IToken[];
};

export interface SnapshotStatementCstNode extends CstNode {
  name: "snapshotStatement";
  children: SnapshotStatementCstChildren;
}

export type SnapshotStatementCstChildren = {
  Snapshot: IToken[];
  Prepare?: IToken[];
  Complete?: IToken[];
};

export interface BackupStatementCstNode extends CstNode {
  name: "backupStatement";
  children: BackupStatementCstChildren;
}

export type BackupStatementCstChildren = {
  Backup: IToken[];
  Database?: IToken[];
  To?: (IToken)[];
  Default?: IToken[];
  Table?: IToken[];
  tableName?: (TableNameCstNode)[];
  Comma?: IToken[];
  stringOrIdentifier?: (StringOrIdentifierCstNode)[];
  Forget?: IToken[];
  Instance?: IToken[];
  StringLiteral?: IToken[];
  From?: IToken[];
  Abort?: IToken[];
};

export interface RestoreTableStatementCstNode extends CstNode {
  name: "restoreTableStatement";
  children: RestoreTableStatementCstChildren;
}

export type RestoreTableStatementCstChildren = {
  Restore: IToken[];
  Table: IToken[];
  tableNameOrString: TableNameOrStringCstNode[];
  From: IToken[];
  stringOrIdentifier: (StringOrIdentifierCstNode)[];
  At?: IToken[];
  Txn?: IToken[];
  NumberLiteral?: IToken[];
  StringLiteral?: IToken[];
  As: IToken[];
  stringOrQualifiedName: StringOrQualifiedNameCstNode[];
  optionalReplicateTo: (OptionalReplicateToCstNode)[];
  Owned?: IToken[];
  By?: IToken[];
};

export interface ResumeRemoteActionCstNode extends CstNode {
  name: "resumeRemoteAction";
  children: ResumeRemoteActionCstChildren;
}

export type ResumeRemoteActionCstChildren = {
  Resume: IToken[];
  Remote: IToken[];
  From: (IToken)[];
  stringOrIdentifier?: StringOrIdentifierCstNode[];
  Table: IToken[];
  StringLiteral: (IToken)[];
  At?: IToken[];
  Latest?: IToken[];
  Backup?: IToken[];
};

export interface SwitchStatementCstNode extends CstNode {
  name: "switchStatement";
  children: SwitchStatementCstChildren;
}

export type SwitchStatementCstChildren = {
  Switch: IToken[];
  Role?: (IToken)[];
  To?: (IToken)[];
  Primary?: IToken[];
  Replica?: IToken[];
  Timeout?: (IToken)[];
  NumberLiteral?: (IToken)[];
  Status?: (IToken)[];
  Cold?: IToken[];
  Storage?: IToken[];
  Manager?: IToken[];
  Force?: IToken[];
  Refresher?: IToken[];
};

export interface CompileViewStatementCstNode extends CstNode {
  name: "compileViewStatement";
  children: CompileViewStatementCstChildren;
}

export type CompileViewStatementCstChildren = {
  Compile: IToken[];
  View: IToken[];
  tableName: TableNameCstNode[];
};

export interface GrantStatementCstNode extends CstNode {
  name: "grantStatement";
  children: GrantStatementCstChildren;
}

export type GrantStatementCstChildren = {
  Grant: (IToken)[];
  permissionList: PermissionListCstNode[];
  On?: IToken[];
  All?: IToken[];
  Tables?: IToken[];
  grantTableTarget?: (GrantTableTargetCstNode)[];
  Comma?: IToken[];
  To: IToken[];
  qualifiedName: QualifiedNameCstNode[];
  With?: IToken[];
  Option?: IToken[];
  Verification?: IToken[];
};

export interface RevokeStatementCstNode extends CstNode {
  name: "revokeStatement";
  children: RevokeStatementCstChildren;
}

export type RevokeStatementCstChildren = {
  Revoke: IToken[];
  permissionList: PermissionListCstNode[];
  On?: IToken[];
  All?: IToken[];
  Tables?: IToken[];
  grantTableTarget?: (GrantTableTargetCstNode)[];
  Comma?: IToken[];
  From: IToken[];
  qualifiedName: QualifiedNameCstNode[];
  With?: IToken[];
  Verification?: IToken[];
};

export interface PermissionListCstNode extends CstNode {
  name: "permissionList";
  children: PermissionListCstChildren;
}

export type PermissionListCstChildren = {
  permissionToken: (PermissionTokenCstNode)[];
  Comma?: IToken[];
};

export interface PermissionTokenCstNode extends CstNode {
  name: "permissionToken";
  children: PermissionTokenCstChildren;
}

export type PermissionTokenCstChildren = {
  identifier?: (IdentifierCstNode)[];
  Select?: IToken[];
  Insert?: IToken[];
  Update?: IToken[];
  Create?: IToken[];
  Drop?: IToken[];
  Alter?: IToken[];
  All?: IToken[];
  Grant?: IToken[];
  Revoke?: IToken[];
  Truncate?: IToken[];
  Copy?: IToken[];
  Show?: IToken[];
  Vacuum?: IToken[];
  Lock?: IToken[];
  Set?: IToken[];
  Rename?: IToken[];
  Materialized?: IToken[];
  View?: IToken[];
  Service?: IToken[];
  Account?: IToken[];
  Table?: IToken[];
  Group?: IToken[];
  Any?: IToken[];
  Limit?: IToken[];
  To?: IToken[];
  Parquet?: IToken[];
  Native?: IToken[];
};

export interface GrantTableTargetCstNode extends CstNode {
  name: "grantTableTarget";
  children: GrantTableTargetCstChildren;
}

export type GrantTableTargetCstChildren = {
  tableName: TableNameCstNode[];
  LParen?: (IToken)[];
  Star?: IToken[];
  Exclude?: IToken[];
  identifier?: (IdentifierCstNode)[];
  Comma?: (IToken)[];
  RParen?: (IToken)[];
};

export interface GrantAssumeServiceAccountStatementCstNode extends CstNode {
  name: "grantAssumeServiceAccountStatement";
  children: GrantAssumeServiceAccountStatementCstChildren;
}

export type GrantAssumeServiceAccountStatementCstChildren = {
  Grant: (IToken)[];
  Assume: IToken[];
  Service: IToken[];
  Account: IToken[];
  qualifiedName: (QualifiedNameCstNode)[];
  To: IToken[];
  Comma?: IToken[];
  With?: IToken[];
  Option?: IToken[];
};

export interface RevokeAssumeServiceAccountStatementCstNode extends CstNode {
  name: "revokeAssumeServiceAccountStatement";
  children: RevokeAssumeServiceAccountStatementCstChildren;
}

export type RevokeAssumeServiceAccountStatementCstChildren = {
  Revoke: IToken[];
  Assume: IToken[];
  Service: IToken[];
  Account: IToken[];
  qualifiedName: (QualifiedNameCstNode)[];
  From: IToken[];
  Comma?: IToken[];
};

export interface VacuumTableStatementCstNode extends CstNode {
  name: "vacuumTableStatement";
  children: VacuumTableStatementCstChildren;
}

export type VacuumTableStatementCstChildren = {
  Vacuum: IToken[];
  Table?: IToken[];
  Partitions?: IToken[];
  tableName: TableNameCstNode[];
};

export interface ResumeWalStatementCstNode extends CstNode {
  name: "resumeWalStatement";
  children: ResumeWalStatementCstChildren;
}

export type ResumeWalStatementCstChildren = {
  Resume: IToken[];
  Wal: IToken[];
  From?: IToken[];
  Transaction?: IToken[];
  Txn?: IToken[];
  NumberLiteral?: IToken[];
  Identifier?: IToken[];
};

export interface SetTypeStatementCstNode extends CstNode {
  name: "setTypeStatement";
  children: SetTypeStatementCstChildren;
}

export type SetTypeStatementCstChildren = {
  Set: IToken[];
  Type: IToken[];
  Bypass?: IToken[];
  Wal: IToken[];
};

export interface SetStatementCstNode extends CstNode {
  name: "setStatement";
  children: SetStatementCstChildren;
}

export type SetStatementCstChildren = {
  Set: IToken[];
  identifier?: IdentifierCstNode[];
  NumberLiteral?: IToken[];
  LongLiteral?: IToken[];
  FloatLiteral?: IToken[];
  DecimalLiteral?: IToken[];
  DurationLiteral?: IToken[];
  Equals?: IToken[];
  To?: IToken[];
  Comma?: IToken[];
  Minus?: IToken[];
  Plus?: IToken[];
  Dot?: IToken[];
  On?: IToken[];
  As?: IToken[];
  All?: IToken[];
  True?: IToken[];
  False?: IToken[];
  Null?: IToken[];
};

export interface TransactionStatementCstNode extends CstNode {
  name: "transactionStatement";
  children: TransactionStatementCstChildren;
}

export type TransactionStatementCstChildren = {
  Begin?: IToken[];
  Commit?: IToken[];
  Rollback?: IToken[];
  Transaction?: IToken[];
};

export interface DeallocateStatementCstNode extends CstNode {
  name: "deallocateStatement";
  children: DeallocateStatementCstChildren;
}

export type DeallocateStatementCstChildren = {
  Deallocate: IToken[];
  identifier: IdentifierCstNode[];
};

export interface PgNoOpStatementCstNode extends CstNode {
  name: "pgNoOpStatement";
  children: PgNoOpStatementCstChildren;
}

export type PgNoOpStatementCstChildren = {
  Discard?: IToken[];
  Close?: IToken[];
  Unlisten?: IToken[];
  Reset?: IToken[];
  All?: IToken[];
  Star?: IToken[];
  identifier?: IdentifierCstNode[];
};

export interface ReindexTableStatementCstNode extends CstNode {
  name: "reindexTableStatement";
  children: ReindexTableStatementCstChildren;
}

export type ReindexTableStatementCstChildren = {
  Reindex: IToken[];
  Table: IToken[];
  tableName: TableNameCstNode[];
  Column?: IToken[];
  identifier?: (IdentifierCstNode)[];
  Comma?: (IToken)[];
  Partition?: IToken[];
  stringOrIdentifier?: (StringOrIdentifierCstNode)[];
  Lock?: IToken[];
  Exclusive?: IToken[];
};

export interface RefreshMaterializedViewStatementCstNode extends CstNode {
  name: "refreshMaterializedViewStatement";
  children: RefreshMaterializedViewStatementCstChildren;
}

export type RefreshMaterializedViewStatementCstChildren = {
  Refresh: IToken[];
  Materialized: IToken[];
  View: IToken[];
  tableName: TableNameCstNode[];
  Full?: IToken[];
  Incremental?: IToken[];
  Stats?: IToken[];
  Range?: IToken[];
  From?: IToken[];
  stringOrIdentifier?: (StringOrIdentifierCstNode)[];
  To?: IToken[];
};

export interface PivotStatementCstNode extends CstNode {
  name: "pivotStatement";
  children: PivotStatementCstChildren;
}

export type PivotStatementCstChildren = {
  LParen: (IToken)[];
  selectStatement?: SelectStatementCstNode[];
  RParen: (IToken)[];
  tableName?: TableNameCstNode[];
  whereClause?: WhereClauseCstNode[];
  Pivot: IToken[];
  pivotBody: PivotBodyCstNode[];
  As?: IToken[];
  identifier?: IdentifierCstNode[];
  orderByClause?: OrderByClauseCstNode[];
  limitClause?: LimitClauseCstNode[];
};

export interface PivotBodyCstNode extends CstNode {
  name: "pivotBody";
  children: PivotBodyCstChildren;
}

export type PivotBodyCstChildren = {
  pivotAggregation: (PivotAggregationCstNode)[];
  Comma?: (IToken)[];
  For: (IToken)[];
  pivotForClause: (PivotForClauseCstNode)[];
  Group?: IToken[];
  By?: IToken[];
  expression?: (ExpressionCstNode)[];
};

export interface PivotAggregationCstNode extends CstNode {
  name: "pivotAggregation";
  children: PivotAggregationCstChildren;
}

export type PivotAggregationCstChildren = {
  expression: ExpressionCstNode[];
  As?: IToken[];
  identifier?: IdentifierCstNode[];
};

export interface PivotForClauseCstNode extends CstNode {
  name: "pivotForClause";
  children: PivotForClauseCstChildren;
}

export type PivotForClauseCstChildren = {
  bitOrExpression: BitOrExpressionCstNode[];
  In: IToken[];
  LParen: IToken[];
  pivotInValue?: (PivotInValueCstNode)[];
  Comma?: IToken[];
  selectStatement?: SelectStatementCstNode[];
  RParen: IToken[];
};

export interface PivotInValueCstNode extends CstNode {
  name: "pivotInValue";
  children: PivotInValueCstChildren;
}

export type PivotInValueCstChildren = {
  expression: ExpressionCstNode[];
  As?: IToken[];
  identifier?: IdentifierCstNode[];
};

export interface ExpressionCstNode extends CstNode {
  name: "expression";
  children: ExpressionCstChildren;
}

export type ExpressionCstChildren = {
  orExpression: OrExpressionCstNode[];
};

export interface OrExpressionCstNode extends CstNode {
  name: "orExpression";
  children: OrExpressionCstChildren;
}

export type OrExpressionCstChildren = {
  andExpression: (AndExpressionCstNode)[];
  Or?: IToken[];
};

export interface AndExpressionCstNode extends CstNode {
  name: "andExpression";
  children: AndExpressionCstChildren;
}

export type AndExpressionCstChildren = {
  notExpression: (NotExpressionCstNode)[];
  And?: IToken[];
};

export interface NotExpressionCstNode extends CstNode {
  name: "notExpression";
  children: NotExpressionCstChildren;
}

export type NotExpressionCstChildren = {
  Not?: IToken[];
  equalityExpression: EqualityExpressionCstNode[];
};

export interface EqualityExpressionCstNode extends CstNode {
  name: "equalityExpression";
  children: EqualityExpressionCstChildren;
}

export type EqualityExpressionCstChildren = {
  relationalExpression: (RelationalExpressionCstNode)[];
  Equals?: IToken[];
  NotEquals?: IToken[];
  All?: IToken[];
  Like?: IToken[];
  Ilike?: IToken[];
  RegexMatch?: IToken[];
  RegexNotMatch?: IToken[];
  RegexNotEquals?: IToken[];
  Not?: IToken[];
  notOperand?: NotExpressionCstNode[];
};

export interface RelationalExpressionCstNode extends CstNode {
  name: "relationalExpression";
  children: RelationalExpressionCstChildren;
}

export type RelationalExpressionCstChildren = {
  setExpression: (SetExpressionCstNode)[];
  LessThan?: IToken[];
  LessThanOrEqual?: IToken[];
  GreaterThan?: IToken[];
  GreaterThanOrEqual?: IToken[];
  Is?: IToken[];
  Not?: IToken[];
  Null?: IToken[];
  True?: IToken[];
  False?: IToken[];
};

export interface SetExpressionCstNode extends CstNode {
  name: "setExpression";
  children: SetExpressionCstChildren;
}

export type SetExpressionCstChildren = {
  bitOrExpression: BitOrExpressionCstNode[];
  Not?: (IToken)[];
  In?: IToken[];
  LParen?: (IToken)[];
  expression?: (ExpressionCstNode)[];
  Comma?: (IToken)[];
  RParen?: (IToken)[];
  inValue?: BitOrExpressionCstNode[];
  Between?: IToken[];
  betweenLow?: BitOrExpressionCstNode[];
  And?: IToken[];
  betweenHigh?: BitOrExpressionCstNode[];
  Within?: IToken[];
  Like?: IToken[];
  Ilike?: IToken[];
  notLikeRight?: BitOrExpressionCstNode[];
};

export interface BitOrExpressionCstNode extends CstNode {
  name: "bitOrExpression";
  children: BitOrExpressionCstChildren;
}

export type BitOrExpressionCstChildren = {
  bitXorExpression: (BitXorExpressionCstNode)[];
  BitOr?: IToken[];
};

export interface BitXorExpressionCstNode extends CstNode {
  name: "bitXorExpression";
  children: BitXorExpressionCstChildren;
}

export type BitXorExpressionCstChildren = {
  bitAndExpression: (BitAndExpressionCstNode)[];
  BitXor?: IToken[];
};

export interface BitAndExpressionCstNode extends CstNode {
  name: "bitAndExpression";
  children: BitAndExpressionCstChildren;
}

export type BitAndExpressionCstChildren = {
  concatExpression: (ConcatExpressionCstNode)[];
  BitAnd?: IToken[];
};

export interface ConcatExpressionCstNode extends CstNode {
  name: "concatExpression";
  children: ConcatExpressionCstChildren;
}

export type ConcatExpressionCstChildren = {
  ipv4ContainmentExpression: (Ipv4ContainmentExpressionCstNode)[];
  Concat?: IToken[];
};

export interface Ipv4ContainmentExpressionCstNode extends CstNode {
  name: "ipv4ContainmentExpression";
  children: Ipv4ContainmentExpressionCstChildren;
}

export type Ipv4ContainmentExpressionCstChildren = {
  additiveExpression: (AdditiveExpressionCstNode)[];
  IPv4ContainedByOrEqual?: IToken[];
  IPv4ContainedBy?: IToken[];
  IPv4ContainsOrEqual?: IToken[];
  IPv4Contains?: IToken[];
};

export interface AdditiveExpressionCstNode extends CstNode {
  name: "additiveExpression";
  children: AdditiveExpressionCstChildren;
}

export type AdditiveExpressionCstChildren = {
  multiplicativeExpression: (MultiplicativeExpressionCstNode)[];
  Plus?: IToken[];
  Minus?: IToken[];
};

export interface MultiplicativeExpressionCstNode extends CstNode {
  name: "multiplicativeExpression";
  children: MultiplicativeExpressionCstChildren;
}

export type MultiplicativeExpressionCstChildren = {
  unaryExpression: (UnaryExpressionCstNode)[];
  Star?: IToken[];
  Divide?: IToken[];
  Modulo?: IToken[];
};

export interface UnaryExpressionCstNode extends CstNode {
  name: "unaryExpression";
  children: UnaryExpressionCstChildren;
}

export type UnaryExpressionCstChildren = {
  Minus?: IToken[];
  RegexMatch?: IToken[];
  typeCastExpression: TypeCastExpressionCstNode[];
};

export interface TypeCastExpressionCstNode extends CstNode {
  name: "typeCastExpression";
  children: TypeCastExpressionCstChildren;
}

export type TypeCastExpressionCstChildren = {
  primaryExpression: PrimaryExpressionCstNode[];
  Dot?: IToken[];
  member?: IdentifierCstNode[];
  LBracket?: IToken[];
  arraySubscript?: (ArraySubscriptCstNode)[];
  Comma?: IToken[];
  RBracket?: IToken[];
  DoubleColon?: IToken[];
  castDataType?: CastDataTypeCstNode[];
  At?: IToken[];
  Time?: IToken[];
  Zone?: IToken[];
  StringLiteral?: IToken[];
  EscapeStringLiteral?: IToken[];
};

export interface ArraySubscriptCstNode extends CstNode {
  name: "arraySubscript";
  children: ArraySubscriptCstChildren;
}

export type ArraySubscriptCstChildren = {
  Colon?: (IToken)[];
  expression?: (ExpressionCstNode)[];
};

export interface PrimaryExpressionCstNode extends CstNode {
  name: "primaryExpression";
  children: PrimaryExpressionCstChildren;
}

export type PrimaryExpressionCstChildren = {
  castExpression?: CastExpressionCstNode[];
  caseExpression?: CaseExpressionCstNode[];
  timestampWithTimeZoneLiteral?: TimestampWithTimeZoneLiteralCstNode[];
  arrayLiteral?: ArrayLiteralCstNode[];
  functionCall?: FunctionCallCstNode[];
  literal?: LiteralCstNode[];
  VariableReference?: IToken[];
  BindVariable?: IToken[];
  identifierExpression?: IdentifierExpressionCstNode[];
  doublePrecisionLiteral?: DoublePrecisionLiteralCstNode[];
  LParen?: IToken[];
  selectStatement?: SelectStatementCstNode[];
  expression?: (ExpressionCstNode)[];
  Comma?: IToken[];
  RParen?: IToken[];
};

export interface ArrayLiteralCstNode extends CstNode {
  name: "arrayLiteral";
  children: ArrayLiteralCstChildren;
}

export type ArrayLiteralCstChildren = {
  Array: IToken[];
  arrayBracketBody: ArrayBracketBodyCstNode[];
};

export interface ArrayBracketBodyCstNode extends CstNode {
  name: "arrayBracketBody";
  children: ArrayBracketBodyCstChildren;
}

export type ArrayBracketBodyCstChildren = {
  LBracket: IToken[];
  arrayElement?: (ArrayElementCstNode)[];
  Comma?: IToken[];
  RBracket: IToken[];
};

export interface ArrayElementCstNode extends CstNode {
  name: "arrayElement";
  children: ArrayElementCstChildren;
}

export type ArrayElementCstChildren = {
  arrayBracketBody?: ArrayBracketBodyCstNode[];
  expression?: ExpressionCstNode[];
};

export interface CastExpressionCstNode extends CstNode {
  name: "castExpression";
  children: CastExpressionCstChildren;
}

export type CastExpressionCstChildren = {
  Cast: IToken[];
  LParen: IToken[];
  expression: ExpressionCstNode[];
  As: IToken[];
  castDataType: CastDataTypeCstNode[];
  RParen: IToken[];
};

export interface CastDataTypeCstNode extends CstNode {
  name: "castDataType";
  children: CastDataTypeCstChildren;
}

export type CastDataTypeCstChildren = {
  timestampWithTimeZoneType?: TimestampWithTimeZoneTypeCstNode[];
  doublePrecisionType?: DoublePrecisionTypeCstNode[];
  dataType?: DataTypeCstNode[];
};

export interface TimestampWithTimeZoneTypeCstNode extends CstNode {
  name: "timestampWithTimeZoneType";
  children: TimestampWithTimeZoneTypeCstChildren;
}

export type TimestampWithTimeZoneTypeCstChildren = {
  Timestamp?: IToken[];
  TimestampNs?: IToken[];
  With: IToken[];
  Time: IToken[];
  Zone: IToken[];
};

export interface DoublePrecisionTypeCstNode extends CstNode {
  name: "doublePrecisionType";
  children: DoublePrecisionTypeCstChildren;
}

export type DoublePrecisionTypeCstChildren = {
  Double: IToken[];
  Precision: IToken[];
  LBracket?: IToken[];
  RBracket?: IToken[];
};

export interface DataTypeCstNode extends CstNode {
  name: "dataType";
  children: DataTypeCstChildren;
}

export type DataTypeCstChildren = {
  Symbol?: IToken[];
  Timestamp?: IToken[];
  Date?: IToken[];
  Int?: IToken[];
  Integer?: IToken[];
  Long?: IToken[];
  Long128?: IToken[];
  Long256?: IToken[];
  Short?: IToken[];
  Byte?: IToken[];
  Float?: IToken[];
  Double?: IToken[];
  Boolean?: IToken[];
  String?: IToken[];
  Char?: IToken[];
  Binary?: IToken[];
  Uuid?: IToken[];
  Ipv4?: IToken[];
  Geohash?: IToken[];
  LParen?: (IToken)[];
  NumberLiteral?: (IToken)[];
  identifier?: IdentifierCstNode[];
  RParen?: (IToken)[];
  Varchar?: IToken[];
  Decimal?: IToken[];
  Comma?: IToken[];
  Interval?: IToken[];
  TimestampNs?: IToken[];
  Text?: IToken[];
  Smallint?: IToken[];
  Bigint?: IToken[];
  Real?: IToken[];
  Bytea?: IToken[];
  Regclass?: IToken[];
  Regprocedure?: IToken[];
  Array?: IToken[];
  Identifier?: IToken[];
  LBracket?: IToken[];
  RBracket?: IToken[];
};

export interface CaseExpressionCstNode extends CstNode {
  name: "caseExpression";
  children: CaseExpressionCstChildren;
}

export type CaseExpressionCstChildren = {
  Case: IToken[];
  expression: (ExpressionCstNode)[];
  When: IToken[];
  Then: IToken[];
  Else?: IToken[];
  End: IToken[];
};

export interface FunctionNameCstNode extends CstNode {
  name: "functionName";
  children: FunctionNameCstChildren;
}

export type FunctionNameCstChildren = {
  identifier?: IdentifierCstNode[];
  Left?: IToken[];
  Right?: IToken[];
};

export interface FunctionCallCstNode extends CstNode {
  name: "functionCall";
  children: FunctionCallCstChildren;
}

export type FunctionCallCstChildren = {
  functionName: FunctionNameCstNode[];
  LParen: IToken[];
  Star?: IToken[];
  Distinct?: IToken[];
  expression?: (ExpressionCstNode)[];
  Comma?: IToken[];
  From?: IToken[];
  RParen: IToken[];
  Ignore?: IToken[];
  Respect?: IToken[];
  Nulls?: IToken[];
  overClause?: OverClauseCstNode[];
};

export interface DoublePrecisionLiteralCstNode extends CstNode {
  name: "doublePrecisionLiteral";
  children: DoublePrecisionLiteralCstChildren;
}

export type DoublePrecisionLiteralCstChildren = {
  Double: IToken[];
  Precision: IToken[];
  StringLiteral?: IToken[];
  EscapeStringLiteral?: IToken[];
};

export interface TimestampWithTimeZoneLiteralCstNode extends CstNode {
  name: "timestampWithTimeZoneLiteral";
  children: TimestampWithTimeZoneLiteralCstChildren;
}

export type TimestampWithTimeZoneLiteralCstChildren = {
  Timestamp?: IToken[];
  TimestampNs?: IToken[];
  With: IToken[];
  Time: IToken[];
  Zone: IToken[];
  StringLiteral?: IToken[];
  EscapeStringLiteral?: IToken[];
};

export interface IdentifierExpressionCstNode extends CstNode {
  name: "identifierExpression";
  children: IdentifierExpressionCstChildren;
}

export type IdentifierExpressionCstChildren = {
  qualifiedName: QualifiedNameCstNode[];
  StringLiteral?: IToken[];
  EscapeStringLiteral?: IToken[];
  LParen?: IToken[];
  selectStatement?: SelectStatementCstNode[];
  Star?: IToken[];
  Distinct?: IToken[];
  expression?: (ExpressionCstNode)[];
  Comma?: IToken[];
  From?: IToken[];
  RParen?: IToken[];
  Ignore?: IToken[];
  Respect?: IToken[];
  Nulls?: IToken[];
  overClause?: OverClauseCstNode[];
};

export interface OverClauseCstNode extends CstNode {
  name: "overClause";
  children: OverClauseCstChildren;
}

export type OverClauseCstChildren = {
  Over: IToken[];
  LParen?: IToken[];
  windowPartitionByClause?: WindowPartitionByClauseCstNode[];
  orderByClause?: OrderByClauseCstNode[];
  windowFrameClause?: WindowFrameClauseCstNode[];
  anchorClause?: AnchorClauseCstNode[];
  RParen?: IToken[];
  identifier?: IdentifierCstNode[];
};

export interface WindowClauseCstNode extends CstNode {
  name: "windowClause";
  children: WindowClauseCstChildren;
}

export type WindowClauseCstChildren = {
  Window: IToken[];
  namedWindow: (NamedWindowCstNode)[];
  Comma?: IToken[];
};

export interface NamedWindowCstNode extends CstNode {
  name: "namedWindow";
  children: NamedWindowCstChildren;
}

export type NamedWindowCstChildren = {
  identifier: IdentifierCstNode[];
  As: IToken[];
  LParen: IToken[];
  windowSpec: WindowSpecCstNode[];
  RParen: IToken[];
};

export interface WindowSpecCstNode extends CstNode {
  name: "windowSpec";
  children: WindowSpecCstChildren;
}

export type WindowSpecCstChildren = {
  identifier?: IdentifierCstNode[];
  windowPartitionByClause?: WindowPartitionByClauseCstNode[];
  orderByClause?: OrderByClauseCstNode[];
  windowFrameClause?: WindowFrameClauseCstNode[];
  anchorClause?: AnchorClauseCstNode[];
};

export interface WindowPartitionByClauseCstNode extends CstNode {
  name: "windowPartitionByClause";
  children: WindowPartitionByClauseCstChildren;
}

export type WindowPartitionByClauseCstChildren = {
  Partition: IToken[];
  By: IToken[];
  expression: (ExpressionCstNode)[];
  Comma?: IToken[];
};

export interface WindowFrameClauseCstNode extends CstNode {
  name: "windowFrameClause";
  children: WindowFrameClauseCstChildren;
}

export type WindowFrameClauseCstChildren = {
  Rows?: IToken[];
  Range?: IToken[];
  Groups?: IToken[];
  Cumulative?: IToken[];
  Between?: IToken[];
  windowFrameBound?: (WindowFrameBoundCstNode)[];
  And?: IToken[];
  Exclude?: IToken[];
  Current?: IToken[];
  Row?: IToken[];
  Group?: IToken[];
  Ties?: IToken[];
  No?: IToken[];
  Others?: IToken[];
};

export interface WindowFrameBoundCstNode extends CstNode {
  name: "windowFrameBound";
  children: WindowFrameBoundCstChildren;
}

export type WindowFrameBoundCstChildren = {
  Unbounded?: IToken[];
  Preceding?: (IToken)[];
  Following?: (IToken)[];
  Current?: IToken[];
  Row?: IToken[];
  durationExpression?: DurationExpressionCstNode[];
  expression?: ExpressionCstNode[];
};

export interface LiteralCstNode extends CstNode {
  name: "literal";
  children: LiteralCstChildren;
}

export type LiteralCstChildren = {
  NumberLiteral?: IToken[];
  StringLiteral?: IToken[];
  True?: IToken[];
  False?: IToken[];
  Null?: IToken[];
  LongLiteral?: IToken[];
  DecimalLiteral?: IToken[];
  DurationLiteral?: IToken[];
  GeohashLiteral?: IToken[];
  GeohashBinaryLiteral?: IToken[];
  Nan?: IToken[];
  HexLiteral?: IToken[];
  FloatLiteral?: IToken[];
  EscapeStringLiteral?: IToken[];
};

export interface BooleanLiteralCstNode extends CstNode {
  name: "booleanLiteral";
  children: BooleanLiteralCstChildren;
}

export type BooleanLiteralCstChildren = {
  True?: IToken[];
  False?: IToken[];
};

export interface PasswordValueCstNode extends CstNode {
  name: "passwordValue";
  children: PasswordValueCstChildren;
}

export type PasswordValueCstChildren = {
  StringLiteral?: IToken[];
  Null?: IToken[];
  True?: IToken[];
  False?: IToken[];
  DurationLiteral?: (IToken)[];
  LongLiteral?: IToken[];
  DecimalLiteral?: IToken[];
  FloatLiteral?: IToken[];
  HexLiteral?: IToken[];
  NumberLiteral?: (IToken)[];
  identifier?: (IdentifierCstNode)[];
  MalformedDurationLiteral?: (IToken)[];
  AnyKeyword?: (IToken)[];
  VariableReference?: (IToken)[];
  BindVariable?: (IToken)[];
  AtSign?: (IToken)[];
};

export interface StringOrIdentifierCstNode extends CstNode {
  name: "stringOrIdentifier";
  children: StringOrIdentifierCstChildren;
}

export type StringOrIdentifierCstChildren = {
  StringLiteral?: IToken[];
  identifier?: IdentifierCstNode[];
};

export interface StringOrQualifiedNameCstNode extends CstNode {
  name: "stringOrQualifiedName";
  children: StringOrQualifiedNameCstChildren;
}

export type StringOrQualifiedNameCstChildren = {
  StringLiteral?: IToken[];
  qualifiedName?: QualifiedNameCstNode[];
};

export interface IntervalValueCstNode extends CstNode {
  name: "intervalValue";
  children: IntervalValueCstChildren;
}

export type IntervalValueCstChildren = {
  DurationLiteral?: IToken[];
  LongLiteral?: IToken[];
  NumberLiteral?: IToken[];
  StringLiteral?: IToken[];
  identifier?: IdentifierCstNode[];
};

export interface TimeZoneValueCstNode extends CstNode {
  name: "timeZoneValue";
  children: TimeZoneValueCstChildren;
}

export type TimeZoneValueCstChildren = {
  StringLiteral?: IToken[];
  identifier?: IdentifierCstNode[];
};

export interface ColumnRefCstNode extends CstNode {
  name: "columnRef";
  children: ColumnRefCstChildren;
}

export type ColumnRefCstChildren = {
  qualifiedName: QualifiedNameCstNode[];
};

export interface TableNameCstNode extends CstNode {
  name: "tableName";
  children: TableNameCstChildren;
}

export type TableNameCstChildren = {
  qualifiedName: QualifiedNameCstNode[];
};

export interface TableNameOrStringCstNode extends CstNode {
  name: "tableNameOrString";
  children: TableNameOrStringCstChildren;
}

export type TableNameOrStringCstChildren = {
  StringLiteral?: IToken[];
  tableName?: TableNameCstNode[];
};

export interface QualifiedNameCstNode extends CstNode {
  name: "qualifiedName";
  children: QualifiedNameCstChildren;
}

export type QualifiedNameCstChildren = {
  identifier: (IdentifierCstNode)[];
  Dot?: IToken[];
};

export interface IdentifierCstNode extends CstNode {
  name: "identifier";
  children: IdentifierCstChildren;
}

export type IdentifierCstChildren = {
  Identifier?: IToken[];
  QuotedIdentifier?: IToken[];
  StringLiteral?: IToken[];
  IdentifierKeyword?: IToken[];
};

export interface ICstNodeVisitor<IN, OUT> extends ICstVisitor<IN, OUT> {
  statements(children: StatementsCstChildren, param?: IN): OUT;
  statement(children: StatementCstChildren, param?: IN): OUT;
  withStatement(children: WithStatementCstChildren, param?: IN): OUT;
  selectStatement(children: SelectStatementCstChildren, param?: IN): OUT;
  selectBody(children: SelectBodyCstChildren, param?: IN): OUT;
  withClause(children: WithClauseCstChildren, param?: IN): OUT;
  cteDefinition(children: CteDefinitionCstChildren, param?: IN): OUT;
  simpleSelect(children: SimpleSelectCstChildren, param?: IN): OUT;
  setOperation(children: SetOperationCstChildren, param?: IN): OUT;
  selectList(children: SelectListCstChildren, param?: IN): OUT;
  selectItem(children: SelectItemCstChildren, param?: IN): OUT;
  qualifiedStar(children: QualifiedStarCstChildren, param?: IN): OUT;
  fromClause(children: FromClauseCstChildren, param?: IN): OUT;
  fromSource(children: FromSourceCstChildren, param?: IN): OUT;
  unnestArg(children: UnnestArgCstChildren, param?: IN): OUT;
  unnestColumnDef(children: UnnestColumnDefCstChildren, param?: IN): OUT;
  unnestClause(children: UnnestClauseCstChildren, param?: IN): OUT;
  implicitSelectBody(children: ImplicitSelectBodyCstChildren, param?: IN): OUT;
  implicitSelectStatement(children: ImplicitSelectStatementCstChildren, param?: IN): OUT;
  tableRef(children: TableRefCstChildren, param?: IN): OUT;
  aliasTimestampDesignation(children: AliasTimestampDesignationCstChildren, param?: IN): OUT;
  tableFunctionCall(children: TableFunctionCallCstChildren, param?: IN): OUT;
  tableFunctionName(children: TableFunctionNameCstChildren, param?: IN): OUT;
  joinClause(children: JoinClauseCstChildren, param?: IN): OUT;
  asofLtJoin(children: AsofLtJoinCstChildren, param?: IN): OUT;
  spliceJoin(children: SpliceJoinCstChildren, param?: IN): OUT;
  windowJoin(children: WindowJoinCstChildren, param?: IN): OUT;
  horizonJoin(children: HorizonJoinCstChildren, param?: IN): OUT;
  horizonOffset(children: HorizonOffsetCstChildren, param?: IN): OUT;
  standardJoin(children: StandardJoinCstChildren, param?: IN): OUT;
  windowJoinBound(children: WindowJoinBoundCstChildren, param?: IN): OUT;
  durationExpression(children: DurationExpressionCstChildren, param?: IN): OUT;
  whereClause(children: WhereClauseCstChildren, param?: IN): OUT;
  sampleByClause(children: SampleByClauseCstChildren, param?: IN): OUT;
  latestOnClause(children: LatestOnClauseCstChildren, param?: IN): OUT;
  latestOnColumn(children: LatestOnColumnCstChildren, param?: IN): OUT;
  subsampleClause(children: SubsampleClauseCstChildren, param?: IN): OUT;
  fillClause(children: FillClauseCstChildren, param?: IN): OUT;
  fillValue(children: FillValueCstChildren, param?: IN): OUT;
  alignToClause(children: AlignToClauseCstChildren, param?: IN): OUT;
  fromToClause(children: FromToClauseCstChildren, param?: IN): OUT;
  groupByClause(children: GroupByClauseCstChildren, param?: IN): OUT;
  groupingSetsSpec(children: GroupingSetsSpecCstChildren, param?: IN): OUT;
  rollupOrCubeSpec(children: RollupOrCubeSpecCstChildren, param?: IN): OUT;
  groupingKey(children: GroupingKeyCstChildren, param?: IN): OUT;
  explicitGroupingSets(children: ExplicitGroupingSetsCstChildren, param?: IN): OUT;
  groupingSet(children: GroupingSetCstChildren, param?: IN): OUT;
  orderByClause(children: OrderByClauseCstChildren, param?: IN): OUT;
  orderByItem(children: OrderByItemCstChildren, param?: IN): OUT;
  limitClause(children: LimitClauseCstChildren, param?: IN): OUT;
  insertStatement(children: InsertStatementCstChildren, param?: IN): OUT;
  valuesClause(children: ValuesClauseCstChildren, param?: IN): OUT;
  valuesList(children: ValuesListCstChildren, param?: IN): OUT;
  updateStatement(children: UpdateStatementCstChildren, param?: IN): OUT;
  setClause(children: SetClauseCstChildren, param?: IN): OUT;
  declareClause(children: DeclareClauseCstChildren, param?: IN): OUT;
  declareAssignment(children: DeclareAssignmentCstChildren, param?: IN): OUT;
  createStatement(children: CreateStatementCstChildren, param?: IN): OUT;
  createViewBody(children: CreateViewBodyCstChildren, param?: IN): OUT;
  createTableBody(children: CreateTableBodyCstChildren, param?: IN): OUT;
  createRemoteTableBody(children: CreateRemoteTableBodyCstChildren, param?: IN): OUT;
  replicateToClause(children: ReplicateToClauseCstChildren, param?: IN): OUT;
  optionalReplicateTo(children: OptionalReplicateToCstChildren, param?: IN): OUT;
  setReplicationClause(children: SetReplicationClauseCstChildren, param?: IN): OUT;
  replicationDestinations(children: ReplicationDestinationsCstChildren, param?: IN): OUT;
  tableFormatKind(children: TableFormatKindCstChildren, param?: IN): OUT;
  optionalTableFormat(children: OptionalTableFormatCstChildren, param?: IN): OUT;
  batchClause(children: BatchClauseCstChildren, param?: IN): OUT;
  dedupClause(children: DedupClauseCstChildren, param?: IN): OUT;
  dedupKeyword(children: DedupKeywordCstChildren, param?: IN): OUT;
  dedupModeKeys(children: DedupModeKeysCstChildren, param?: IN): OUT;
  keyColumn(children: KeyColumnCstChildren, param?: IN): OUT;
  createUserStatement(children: CreateUserStatementCstChildren, param?: IN): OUT;
  createGroupStatement(children: CreateGroupStatementCstChildren, param?: IN): OUT;
  createServiceAccountStatement(children: CreateServiceAccountStatementCstChildren, param?: IN): OUT;
  createMaterializedViewBody(children: CreateMaterializedViewBodyCstChildren, param?: IN): OUT;
  expireRowsClause(children: ExpireRowsClauseCstChildren, param?: IN): OUT;
  optionalExpireRows(children: OptionalExpireRowsCstChildren, param?: IN): OUT;
  materializedViewRefresh(children: MaterializedViewRefreshCstChildren, param?: IN): OUT;
  materializedViewPeriod(children: MaterializedViewPeriodCstChildren, param?: IN): OUT;
  materializedViewPartition(children: MaterializedViewPartitionCstChildren, param?: IN): OUT;
  ttlClause(children: TtlClauseCstChildren, param?: IN): OUT;
  columnDefinition(children: ColumnDefinitionCstChildren, param?: IN): OUT;
  columnNullModifier(children: ColumnNullModifierCstChildren, param?: IN): OUT;
  parquetConfig(children: ParquetConfigCstChildren, param?: IN): OUT;
  parquetEncoding(children: ParquetEncodingCstChildren, param?: IN): OUT;
  parquetCompression(children: ParquetCompressionCstChildren, param?: IN): OUT;
  optionalStoragePolicy(children: OptionalStoragePolicyCstChildren, param?: IN): OUT;
  storagePolicy(children: StoragePolicyCstChildren, param?: IN): OUT;
  storagePolicyClause(children: StoragePolicyClauseCstChildren, param?: IN): OUT;
  storagePolicyTtl(children: StoragePolicyTtlCstChildren, param?: IN): OUT;
  storagePolicyTimeUnit(children: StoragePolicyTimeUnitCstChildren, param?: IN): OUT;
  castDefinition(children: CastDefinitionCstChildren, param?: IN): OUT;
  indexTypeOptions(children: IndexTypeOptionsCstChildren, param?: IN): OUT;
  indexDefinition(children: IndexDefinitionCstChildren, param?: IN): OUT;
  tableParamName(children: TableParamNameCstChildren, param?: IN): OUT;
  tableParam(children: TableParamCstChildren, param?: IN): OUT;
  createLiveViewBody(children: CreateLiveViewBodyCstChildren, param?: IN): OUT;
  dropLiveViewStatement(children: DropLiveViewStatementCstChildren, param?: IN): OUT;
  alterLiveViewStatement(children: AlterLiveViewStatementCstChildren, param?: IN): OUT;
  anchorClause(children: AnchorClauseCstChildren, param?: IN): OUT;
  partitionPeriod(children: PartitionPeriodCstChildren, param?: IN): OUT;
  timeUnit(children: TimeUnitCstChildren, param?: IN): OUT;
  alterStatement(children: AlterStatementCstChildren, param?: IN): OUT;
  alterGroupStatement(children: AlterGroupStatementCstChildren, param?: IN): OUT;
  alterViewStatement(children: AlterViewStatementCstChildren, param?: IN): OUT;
  alterUserStatement(children: AlterUserStatementCstChildren, param?: IN): OUT;
  alterServiceAccountStatement(children: AlterServiceAccountStatementCstChildren, param?: IN): OUT;
  alterUserAction(children: AlterUserActionCstChildren, param?: IN): OUT;
  memoryLimit(children: MemoryLimitCstChildren, param?: IN): OUT;
  alterTableStatement(children: AlterTableStatementCstChildren, param?: IN): OUT;
  alterTableAction(children: AlterTableActionCstChildren, param?: IN): OUT;
  alterTableAddColumns(children: AlterTableAddColumnsCstChildren, param?: IN): OUT;
  addColumnItem(children: AddColumnItemCstChildren, param?: IN): OUT;
  alterColumnTypeIndex(children: AlterColumnTypeIndexCstChildren, param?: IN): OUT;
  alterTableForceAction(children: AlterTableForceActionCstChildren, param?: IN): OUT;
  alterTableCompactAction(children: AlterTableCompactActionCstChildren, param?: IN): OUT;
  compactPartitionName(children: CompactPartitionNameCstChildren, param?: IN): OUT;
  convertPartitionTarget(children: ConvertPartitionTargetCstChildren, param?: IN): OUT;
  alterMaterializedViewStatement(children: AlterMaterializedViewStatementCstChildren, param?: IN): OUT;
  suspendWalWith(children: SuspendWalWithCstChildren, param?: IN): OUT;
  alterMaterializedViewAction(children: AlterMaterializedViewActionCstChildren, param?: IN): OUT;
  dropStatement(children: DropStatementCstChildren, param?: IN): OUT;
  createResourceGroupStatement(children: CreateResourceGroupStatementCstChildren, param?: IN): OUT;
  alterResourceGroupStatement(children: AlterResourceGroupStatementCstChildren, param?: IN): OUT;
  dropResourceGroupStatement(children: DropResourceGroupStatementCstChildren, param?: IN): OUT;
  resourceGroupPolicy(children: ResourceGroupPolicyCstChildren, param?: IN): OUT;
  resourceGroupOption(children: ResourceGroupOptionCstChildren, param?: IN): OUT;
  principalResourceGroupAction(children: PrincipalResourceGroupActionCstChildren, param?: IN): OUT;
  dropViewStatement(children: DropViewStatementCstChildren, param?: IN): OUT;
  dropTableStatement(children: DropTableStatementCstChildren, param?: IN): OUT;
  dropMaterializedViewStatement(children: DropMaterializedViewStatementCstChildren, param?: IN): OUT;
  dropUserStatement(children: DropUserStatementCstChildren, param?: IN): OUT;
  dropGroupStatement(children: DropGroupStatementCstChildren, param?: IN): OUT;
  dropServiceAccountStatement(children: DropServiceAccountStatementCstChildren, param?: IN): OUT;
  truncateTableStatement(children: TruncateTableStatementCstChildren, param?: IN): OUT;
  renameTableStatement(children: RenameTableStatementCstChildren, param?: IN): OUT;
  addUserStatement(children: AddUserStatementCstChildren, param?: IN): OUT;
  removeUserStatement(children: RemoveUserStatementCstChildren, param?: IN): OUT;
  assumeServiceAccountStatement(children: AssumeServiceAccountStatementCstChildren, param?: IN): OUT;
  exitServiceAccountStatement(children: ExitServiceAccountStatementCstChildren, param?: IN): OUT;
  cancelQueryStatement(children: CancelQueryStatementCstChildren, param?: IN): OUT;
  showCreateDatabaseCategory(children: ShowCreateDatabaseCategoryCstChildren, param?: IN): OUT;
  showStatement(children: ShowStatementCstChildren, param?: IN): OUT;
  explainStatement(children: ExplainStatementCstChildren, param?: IN): OUT;
  copyStatement(children: CopyStatementCstChildren, param?: IN): OUT;
  copyCancel(children: CopyCancelCstChildren, param?: IN): OUT;
  copyPermissions(children: CopyPermissionsCstChildren, param?: IN): OUT;
  copyFrom(children: CopyFromCstChildren, param?: IN): OUT;
  copyTo(children: CopyToCstChildren, param?: IN): OUT;
  copyOptions(children: CopyOptionsCstChildren, param?: IN): OUT;
  copyOption(children: CopyOptionCstChildren, param?: IN): OUT;
  checkpointStatement(children: CheckpointStatementCstChildren, param?: IN): OUT;
  snapshotStatement(children: SnapshotStatementCstChildren, param?: IN): OUT;
  backupStatement(children: BackupStatementCstChildren, param?: IN): OUT;
  restoreTableStatement(children: RestoreTableStatementCstChildren, param?: IN): OUT;
  resumeRemoteAction(children: ResumeRemoteActionCstChildren, param?: IN): OUT;
  switchStatement(children: SwitchStatementCstChildren, param?: IN): OUT;
  compileViewStatement(children: CompileViewStatementCstChildren, param?: IN): OUT;
  grantStatement(children: GrantStatementCstChildren, param?: IN): OUT;
  revokeStatement(children: RevokeStatementCstChildren, param?: IN): OUT;
  permissionList(children: PermissionListCstChildren, param?: IN): OUT;
  permissionToken(children: PermissionTokenCstChildren, param?: IN): OUT;
  grantTableTarget(children: GrantTableTargetCstChildren, param?: IN): OUT;
  grantAssumeServiceAccountStatement(children: GrantAssumeServiceAccountStatementCstChildren, param?: IN): OUT;
  revokeAssumeServiceAccountStatement(children: RevokeAssumeServiceAccountStatementCstChildren, param?: IN): OUT;
  vacuumTableStatement(children: VacuumTableStatementCstChildren, param?: IN): OUT;
  resumeWalStatement(children: ResumeWalStatementCstChildren, param?: IN): OUT;
  setTypeStatement(children: SetTypeStatementCstChildren, param?: IN): OUT;
  setStatement(children: SetStatementCstChildren, param?: IN): OUT;
  transactionStatement(children: TransactionStatementCstChildren, param?: IN): OUT;
  deallocateStatement(children: DeallocateStatementCstChildren, param?: IN): OUT;
  pgNoOpStatement(children: PgNoOpStatementCstChildren, param?: IN): OUT;
  reindexTableStatement(children: ReindexTableStatementCstChildren, param?: IN): OUT;
  refreshMaterializedViewStatement(children: RefreshMaterializedViewStatementCstChildren, param?: IN): OUT;
  pivotStatement(children: PivotStatementCstChildren, param?: IN): OUT;
  pivotBody(children: PivotBodyCstChildren, param?: IN): OUT;
  pivotAggregation(children: PivotAggregationCstChildren, param?: IN): OUT;
  pivotForClause(children: PivotForClauseCstChildren, param?: IN): OUT;
  pivotInValue(children: PivotInValueCstChildren, param?: IN): OUT;
  expression(children: ExpressionCstChildren, param?: IN): OUT;
  orExpression(children: OrExpressionCstChildren, param?: IN): OUT;
  andExpression(children: AndExpressionCstChildren, param?: IN): OUT;
  notExpression(children: NotExpressionCstChildren, param?: IN): OUT;
  equalityExpression(children: EqualityExpressionCstChildren, param?: IN): OUT;
  relationalExpression(children: RelationalExpressionCstChildren, param?: IN): OUT;
  setExpression(children: SetExpressionCstChildren, param?: IN): OUT;
  bitOrExpression(children: BitOrExpressionCstChildren, param?: IN): OUT;
  bitXorExpression(children: BitXorExpressionCstChildren, param?: IN): OUT;
  bitAndExpression(children: BitAndExpressionCstChildren, param?: IN): OUT;
  concatExpression(children: ConcatExpressionCstChildren, param?: IN): OUT;
  ipv4ContainmentExpression(children: Ipv4ContainmentExpressionCstChildren, param?: IN): OUT;
  additiveExpression(children: AdditiveExpressionCstChildren, param?: IN): OUT;
  multiplicativeExpression(children: MultiplicativeExpressionCstChildren, param?: IN): OUT;
  unaryExpression(children: UnaryExpressionCstChildren, param?: IN): OUT;
  typeCastExpression(children: TypeCastExpressionCstChildren, param?: IN): OUT;
  arraySubscript(children: ArraySubscriptCstChildren, param?: IN): OUT;
  primaryExpression(children: PrimaryExpressionCstChildren, param?: IN): OUT;
  arrayLiteral(children: ArrayLiteralCstChildren, param?: IN): OUT;
  arrayBracketBody(children: ArrayBracketBodyCstChildren, param?: IN): OUT;
  arrayElement(children: ArrayElementCstChildren, param?: IN): OUT;
  castExpression(children: CastExpressionCstChildren, param?: IN): OUT;
  castDataType(children: CastDataTypeCstChildren, param?: IN): OUT;
  timestampWithTimeZoneType(children: TimestampWithTimeZoneTypeCstChildren, param?: IN): OUT;
  doublePrecisionType(children: DoublePrecisionTypeCstChildren, param?: IN): OUT;
  dataType(children: DataTypeCstChildren, param?: IN): OUT;
  caseExpression(children: CaseExpressionCstChildren, param?: IN): OUT;
  functionName(children: FunctionNameCstChildren, param?: IN): OUT;
  functionCall(children: FunctionCallCstChildren, param?: IN): OUT;
  doublePrecisionLiteral(children: DoublePrecisionLiteralCstChildren, param?: IN): OUT;
  timestampWithTimeZoneLiteral(children: TimestampWithTimeZoneLiteralCstChildren, param?: IN): OUT;
  identifierExpression(children: IdentifierExpressionCstChildren, param?: IN): OUT;
  overClause(children: OverClauseCstChildren, param?: IN): OUT;
  windowClause(children: WindowClauseCstChildren, param?: IN): OUT;
  namedWindow(children: NamedWindowCstChildren, param?: IN): OUT;
  windowSpec(children: WindowSpecCstChildren, param?: IN): OUT;
  windowPartitionByClause(children: WindowPartitionByClauseCstChildren, param?: IN): OUT;
  windowFrameClause(children: WindowFrameClauseCstChildren, param?: IN): OUT;
  windowFrameBound(children: WindowFrameBoundCstChildren, param?: IN): OUT;
  literal(children: LiteralCstChildren, param?: IN): OUT;
  booleanLiteral(children: BooleanLiteralCstChildren, param?: IN): OUT;
  passwordValue(children: PasswordValueCstChildren, param?: IN): OUT;
  stringOrIdentifier(children: StringOrIdentifierCstChildren, param?: IN): OUT;
  stringOrQualifiedName(children: StringOrQualifiedNameCstChildren, param?: IN): OUT;
  intervalValue(children: IntervalValueCstChildren, param?: IN): OUT;
  timeZoneValue(children: TimeZoneValueCstChildren, param?: IN): OUT;
  columnRef(children: ColumnRefCstChildren, param?: IN): OUT;
  tableName(children: TableNameCstChildren, param?: IN): OUT;
  tableNameOrString(children: TableNameOrStringCstChildren, param?: IN): OUT;
  qualifiedName(children: QualifiedNameCstChildren, param?: IN): OUT;
  identifier(children: IdentifierCstChildren, param?: IN): OUT;
}
