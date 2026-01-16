import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { X, Plus, Search, Filter, Brain, Layers } from "lucide-react";
import type { Selector, ObjectType } from "@shared/schema";
import {
  PRODUCT_FAMILIES,
  ISSUE_TYPES,
  SUB_ISSUE_TYPES,
  CASE_ORIGINS,
  QUEUES,
  SEGMENTS,
  REGIONS,
  PRIORITIES,
  INTENT_LABELS,
  OPPORTUNITY_STAGES,
  RISK_FLAGS,
  LEAD_SOURCES,
  LEAD_STATUSES,
  ACCOUNT_TIERS,
  INDUSTRIES,
} from "@shared/schema";

interface RecordSelectionBuilderProps {
  value: Selector;
  onChange: (selector: Selector) => void;
  objectType: ObjectType;
  previewCount?: number;
  totalRecords?: number;
}

const AMOUNT_RANGES = ["$0-10k", "$10k-50k", "$50k-100k", "$100k-500k", "$500k+"];
const DAYS_SINCE_ACTIVITY_RANGES = ["0-7 days", "8-14 days", "15-30 days", "31-60 days", "60+ days"];
const LAST_CONTACTED_DAYS = ["Today", "1-2 days", "3-7 days", "8-14 days", "15+ days"];
const HEALTH_SCORE_RANGES = ["0-20 (Critical)", "21-40 (At Risk)", "41-60 (Neutral)", "61-80 (Good)", "81-100 (Excellent)"];

export function RecordSelectionBuilder({
  value,
  onChange,
  objectType,
  previewCount,
  totalRecords,
}: RecordSelectionBuilderProps) {
  const [includeKeyword, setIncludeKeyword] = useState("");
  const [excludeKeyword, setExcludeKeyword] = useState("");

  const objectLabel = objectType === "Case" ? "case" : objectType === "Opportunity" ? "opportunity" : objectType === "Lead" ? "lead" : "account";
  const pluralLabel = objectType === "Case" ? "cases" : objectType === "Opportunity" ? "opportunities" : objectType === "Lead" ? "leads" : "accounts";

  const handleModeChange = (mode: Selector["mode"]) => {
    onChange({ ...value, mode });
  };

  const addIncludeKeyword = () => {
    if (!includeKeyword.trim()) return;
    const current = value.keywords?.include || [];
    if (!current.includes(includeKeyword.trim())) {
      onChange({
        ...value,
        keywords: {
          ...value.keywords,
          include: [...current, includeKeyword.trim()],
          exclude: value.keywords?.exclude || [],
          matchType: value.keywords?.matchType || "contains",
          operator: value.keywords?.operator || "OR",
        },
      });
    }
    setIncludeKeyword("");
  };

  const removeIncludeKeyword = (keyword: string) => {
    const current = value.keywords?.include || [];
    onChange({
      ...value,
      keywords: {
        ...value.keywords,
        include: current.filter((k) => k !== keyword),
        exclude: value.keywords?.exclude || [],
        matchType: value.keywords?.matchType || "contains",
        operator: value.keywords?.operator || "OR",
      },
    });
  };

  const addExcludeKeyword = () => {
    if (!excludeKeyword.trim()) return;
    const current = value.keywords?.exclude || [];
    if (!current.includes(excludeKeyword.trim())) {
      onChange({
        ...value,
        keywords: {
          ...value.keywords,
          include: value.keywords?.include || [],
          exclude: [...current, excludeKeyword.trim()],
          matchType: value.keywords?.matchType || "contains",
          operator: value.keywords?.operator || "OR",
        },
      });
    }
    setExcludeKeyword("");
  };

  const removeExcludeKeyword = (keyword: string) => {
    const current = value.keywords?.exclude || [];
    onChange({
      ...value,
      keywords: {
        ...value.keywords,
        include: value.keywords?.include || [],
        exclude: current.filter((k) => k !== keyword),
        matchType: value.keywords?.matchType || "contains",
        operator: value.keywords?.operator || "OR",
      },
    });
  };

  const updateKeywordsMatchType = (matchType: "contains" | "exact" | "startsWith") => {
    onChange({
      ...value,
      keywords: {
        ...value.keywords,
        include: value.keywords?.include || [],
        exclude: value.keywords?.exclude || [],
        matchType,
        operator: value.keywords?.operator || "OR",
      },
    });
  };

  const updateKeywordsOperator = (operator: "AND" | "OR") => {
    onChange({
      ...value,
      keywords: {
        ...value.keywords,
        include: value.keywords?.include || [],
        exclude: value.keywords?.exclude || [],
        matchType: value.keywords?.matchType || "contains",
        operator,
      },
    });
  };

  const updateCategorization = (field: string, values: string[]) => {
    onChange({
      ...value,
      categorization: {
        ...value.categorization,
        operator: value.categorization?.operator || "AND",
        [field]: values,
      },
    });
  };

  const toggleCategorizationValue = (field: string, val: string) => {
    if (field === "operator") return;
    const current = (value.categorization?.[field as keyof typeof value.categorization] as string[]) || [];
    const newValues = current.includes(val)
      ? current.filter((v) => v !== val)
      : [...current, val];
    updateCategorization(field, newValues);
  };

  const updateCategorizationOperator = (operator: "AND" | "OR") => {
    onChange({
      ...value,
      categorization: {
        ...value.categorization,
        operator,
      },
    });
  };

  const updateIntent = (field: "label" | "minConfidence", val: string | number) => {
    onChange({
      ...value,
      intent: {
        label: field === "label" ? (val as string) : value.intent?.label || "",
        minConfidence:
          field === "minConfidence"
            ? (val as number)
            : value.intent?.minConfidence || 0.5,
      },
    });
  };

  const renderMultiSelect = (field: string, options: readonly string[], label: string) => {
    const selected = (value.categorization?.[field as keyof typeof value.categorization] as string[]) || [];

    return (
      <div className="space-y-2">
        <Label className="text-sm font-medium">{label}</Label>
        <div className="flex flex-wrap gap-1.5">
          {options.map((opt) => (
            <Badge
              key={opt}
              variant={selected.includes(opt) ? "default" : "outline"}
              className="cursor-pointer text-xs"
              onClick={() => toggleCategorizationValue(field, opt)}
              data-testid={`badge-${field}-${opt}`}
            >
              {opt}
            </Badge>
          ))}
        </div>
      </div>
    );
  };

  const renderCategorizationFields = () => {
    switch (objectType) {
      case "Case":
        return (
          <div className="grid grid-cols-2 gap-4">
            {renderMultiSelect("productFamily", PRODUCT_FAMILIES, "Product Family")}
            {renderMultiSelect("issueType", ISSUE_TYPES, "Issue Type")}
            {renderMultiSelect("subIssueType", SUB_ISSUE_TYPES, "Sub-Issue Type")}
            {renderMultiSelect("caseOrigin", CASE_ORIGINS, "Case Origin")}
            {renderMultiSelect("queue", QUEUES, "Queue")}
            {renderMultiSelect("segment", SEGMENTS, "Segment")}
            {renderMultiSelect("region", REGIONS, "Region")}
            {renderMultiSelect("priority", PRIORITIES, "Priority")}
          </div>
        );
      case "Opportunity":
        return (
          <div className="grid grid-cols-2 gap-4">
            {renderMultiSelect("stage", OPPORTUNITY_STAGES, "Stage")}
            {renderMultiSelect("riskFlag", RISK_FLAGS, "Risk Flag")}
            {renderMultiSelect("region", REGIONS, "Region")}
            {renderMultiSelect("amountRange", AMOUNT_RANGES, "Amount Range")}
            {renderMultiSelect("daysSinceActivityRange", DAYS_SINCE_ACTIVITY_RANGES, "Days Since Activity")}
          </div>
        );
      case "Lead":
        return (
          <div className="grid grid-cols-2 gap-4">
            {renderMultiSelect("source", LEAD_SOURCES, "Lead Source")}
            {renderMultiSelect("status", LEAD_STATUSES, "Status")}
            {renderMultiSelect("region", REGIONS, "Region")}
            {renderMultiSelect("lastContactedDaysRange", LAST_CONTACTED_DAYS, "Last Contacted")}
          </div>
        );
      case "Account":
        return (
          <div className="grid grid-cols-2 gap-4">
            {renderMultiSelect("tier", ACCOUNT_TIERS, "Account Tier")}
            {renderMultiSelect("industry", INDUSTRIES, "Industry")}
            {renderMultiSelect("region", REGIONS, "Region")}
            {renderMultiSelect("riskFlag", RISK_FLAGS, "Risk Flag")}
            {renderMultiSelect("healthScoreRange", HEALTH_SCORE_RANGES, "Health Score")}
          </div>
        );
      default:
        return null;
    }
  };

  const renderCombinedCategories = () => {
    switch (objectType) {
      case "Case":
        return (
          <>
            {renderMultiSelect("issueType", ISSUE_TYPES, "Issue Type")}
            {renderMultiSelect("priority", PRIORITIES, "Priority")}
          </>
        );
      case "Opportunity":
        return (
          <>
            {renderMultiSelect("stage", OPPORTUNITY_STAGES, "Stage")}
            {renderMultiSelect("riskFlag", RISK_FLAGS, "Risk Flag")}
          </>
        );
      case "Lead":
        return (
          <>
            {renderMultiSelect("source", LEAD_SOURCES, "Source")}
            {renderMultiSelect("status", LEAD_STATUSES, "Status")}
          </>
        );
      case "Account":
        return (
          <>
            {renderMultiSelect("tier", ACCOUNT_TIERS, "Tier")}
            {renderMultiSelect("healthScoreRange", HEALTH_SCORE_RANGES, "Health Score")}
          </>
        );
      default:
        return null;
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <CardTitle className="text-lg flex items-center gap-2">
            <Filter className="h-5 w-5" />
            {objectType} Selection Builder
          </CardTitle>
          {previewCount !== undefined && totalRecords !== undefined && (
            <Badge variant="secondary" className="text-sm" data-testid="badge-preview-count">
              {previewCount} / {totalRecords} {pluralLabel} matched
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>Selection Mode</Label>
          <Tabs value={value.mode} onValueChange={(v) => handleModeChange(v as Selector["mode"])}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="keywords" className="flex items-center gap-1" data-testid="tab-keywords">
                <Search className="h-3.5 w-3.5" />
                Keywords
              </TabsTrigger>
              <TabsTrigger value="categorization" className="flex items-center gap-1" data-testid="tab-categorization">
                <Layers className="h-3.5 w-3.5" />
                Categories
              </TabsTrigger>
              <TabsTrigger value="intent" className="flex items-center gap-1" data-testid="tab-intent">
                <Brain className="h-3.5 w-3.5" />
                Intent
              </TabsTrigger>
              <TabsTrigger value="combined" className="flex items-center gap-1" data-testid="tab-combined">
                <Filter className="h-3.5 w-3.5" />
                Combined
              </TabsTrigger>
            </TabsList>

            <TabsContent value="keywords" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Match Type</Label>
                  <Select
                    value={value.keywords?.matchType || "contains"}
                    onValueChange={(v) => updateKeywordsMatchType(v as "contains" | "exact" | "startsWith")}
                  >
                    <SelectTrigger data-testid="select-match-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="contains">Contains</SelectItem>
                      <SelectItem value="exact">Exact Match</SelectItem>
                      <SelectItem value="startsWith">Starts With</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Operator</Label>
                  <Select
                    value={value.keywords?.operator || "OR"}
                    onValueChange={(v) => updateKeywordsOperator(v as "AND" | "OR")}
                  >
                    <SelectTrigger data-testid="select-keywords-operator">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="OR">OR (any keyword)</SelectItem>
                      <SelectItem value="AND">AND (all keywords)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Include Keywords</Label>
                <div className="flex gap-2">
                  <Input
                    placeholder="Enter keyword to include..."
                    value={includeKeyword}
                    onChange={(e) => setIncludeKeyword(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addIncludeKeyword())}
                    data-testid="input-include-keyword"
                  />
                  <Button type="button" size="icon" onClick={addIncludeKeyword} data-testid="button-add-include">
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5 min-h-[32px]">
                  {(value.keywords?.include || []).map((kw) => (
                    <Badge key={kw} variant="default" className="gap-1">
                      {kw}
                      <X
                        className="h-3 w-3 cursor-pointer"
                        onClick={() => removeIncludeKeyword(kw)}
                      />
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Exclude Keywords</Label>
                <div className="flex gap-2">
                  <Input
                    placeholder="Enter keyword to exclude..."
                    value={excludeKeyword}
                    onChange={(e) => setExcludeKeyword(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addExcludeKeyword())}
                    data-testid="input-exclude-keyword"
                  />
                  <Button type="button" size="icon" onClick={addExcludeKeyword} data-testid="button-add-exclude">
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5 min-h-[32px]">
                  {(value.keywords?.exclude || []).map((kw) => (
                    <Badge key={kw} variant="destructive" className="gap-1">
                      {kw}
                      <X
                        className="h-3 w-3 cursor-pointer"
                        onClick={() => removeExcludeKeyword(kw)}
                      />
                    </Badge>
                  ))}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="categorization" className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Fields Operator</Label>
                <Select
                  value={value.categorization?.operator || "AND"}
                  onValueChange={(v) => updateCategorizationOperator(v as "AND" | "OR")}
                >
                  <SelectTrigger className="w-48" data-testid="select-categorization-operator">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AND">AND (all fields must match)</SelectItem>
                    <SelectItem value="OR">OR (any field matches)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {renderCategorizationFields()}
            </TabsContent>

            <TabsContent value="intent" className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Intent Label</Label>
                <Select
                  value={value.intent?.label || ""}
                  onValueChange={(v) => updateIntent("label", v)}
                >
                  <SelectTrigger data-testid="select-intent-label">
                    <SelectValue placeholder="Select detected intent..." />
                  </SelectTrigger>
                  <SelectContent>
                    {INTENT_LABELS.map((label) => (
                      <SelectItem key={label} value={label}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Minimum Confidence</Label>
                  <Badge variant="outline">
                    {((value.intent?.minConfidence || 0.5) * 100).toFixed(0)}%
                  </Badge>
                </div>
                <Slider
                  value={[(value.intent?.minConfidence || 0.5) * 100]}
                  onValueChange={([v]) => updateIntent("minConfidence", v / 100)}
                  min={0}
                  max={100}
                  step={5}
                  className="w-full"
                  data-testid="slider-confidence"
                />
                <p className="text-xs text-muted-foreground">
                  Only {pluralLabel} with intent confidence at or above this threshold will be selected.
                </p>
              </div>
            </TabsContent>

            <TabsContent value="combined" className="space-y-4 mt-4">
              <p className="text-sm text-muted-foreground">
                Combined mode uses OR logic across all selection types. A {objectLabel} matches if it satisfies
                any of the configured rules (keywords, categorization, or intent).
              </p>

              <div className="grid gap-4">
                <Card>
                  <CardHeader className="py-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Search className="h-4 w-4" /> Keywords
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 space-y-3">
                    <div className="flex gap-2">
                      <Input
                        placeholder="Add include keyword..."
                        value={includeKeyword}
                        onChange={(e) => setIncludeKeyword(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addIncludeKeyword())}
                      />
                      <Button type="button" size="icon" onClick={addIncludeKeyword}>
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-1.5 min-h-[24px]">
                      {(value.keywords?.include || []).map((kw) => (
                        <Badge key={kw} variant="default" className="gap-1 text-xs">
                          {kw}
                          <X className="h-3 w-3 cursor-pointer" onClick={() => removeIncludeKeyword(kw)} />
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="py-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Layers className="h-4 w-4" /> Categories
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 grid grid-cols-2 gap-3">
                    {renderCombinedCategories()}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="py-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Brain className="h-4 w-4" /> Intent
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 space-y-3">
                    <Select
                      value={value.intent?.label || ""}
                      onValueChange={(v) => updateIntent("label", v)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select intent..." />
                      </SelectTrigger>
                      <SelectContent>
                        {INTENT_LABELS.map((label) => (
                          <SelectItem key={label} value={label}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </CardContent>
    </Card>
  );
}
