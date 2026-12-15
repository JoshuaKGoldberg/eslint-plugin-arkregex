import { rule as noInvalidRegex } from "./no-invalid-regex.ts";
import { rule as noMissingGFlag } from "./no-missing-g-flag.ts";
import { rule as noNeverNarrowing } from "./no-never-narrowing.ts";
import { rule as noRuntimeInfer } from "./no-runtime-infer.ts";
import { rule as noUnescapedBoundaries } from "./no-unescaped-boundaries.ts";
import { rule as noUntypedAs } from "./no-untyped-as.ts";
import { rule as noWideningAnnotations } from "./no-widening-annotations.ts";
import { rule as preferExec } from "./prefer-exec.ts";
import { rule as preferRegex } from "./prefer-regex.ts";
import { rule as validAsTypes } from "./valid-as-types.ts";

export const rules = {
	"no-invalid-regex": noInvalidRegex,
	"no-missing-g-flag": noMissingGFlag,
	"no-never-narrowing": noNeverNarrowing,
	"no-runtime-infer": noRuntimeInfer,
	"no-unescaped-boundaries": noUnescapedBoundaries,
	"no-untyped-as": noUntypedAs,
	"no-widening-annotations": noWideningAnnotations,
	"prefer-exec": preferExec,
	"prefer-regex": preferRegex,
	"valid-as-types": validAsTypes,
};
