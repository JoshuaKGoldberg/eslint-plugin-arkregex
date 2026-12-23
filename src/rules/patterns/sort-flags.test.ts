import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./sort-flags.ts";

const ruleTester = createRuleTester();

ruleTester.run("sort-flags", rule, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w", "yusimg");
`,
			errors: [{ column: 14, endColumn: 22, line: 3, messageId: "unsorted" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\w", "gimsuy");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w", "yvsimg");
`,
			errors: [{ column: 14, endColumn: 22, line: 3, messageId: "unsorted" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\w", "gimsvy");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w", "yusimgd");
`,
			errors: [{ column: 14, endColumn: 23, line: 3, messageId: "unsorted" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\w", "dgimsuy");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w)", "ui");
`,
			errors: [{ column: 15, endColumn: 19, line: 3, messageId: "unsorted" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\w)", "iu");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex('a' + b, 'us');
`,
			errors: [{ column: 16, endColumn: 20, line: 3, messageId: "unsorted" }],
			output: `
import { regex } from "arkregex";
regex('a' + b, 'su');
`,
		},
		{
			code: `
import { regex } from "arkregex";
var a = "foo";
regex(foo, 'us');
regex(foo, 'u');
`,
			errors: [{ column: 12, endColumn: 16, line: 4, messageId: "unsorted" }],
			output: `
import { regex } from "arkregex";
var a = "foo";
regex(foo, 'su');
regex(foo, 'u');
`,
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("\\w", "i");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\w", "im");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\w", "gi");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\w", "gimsuy");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\w", "gimsvy");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\w", "dgimsuy");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\w", "dgimsvy");
`,
		String.raw`
import { regex } from "arkregex";
const flags = "yusimg";
regex("\\w", flags);
regex("\\w", flags);
`,
	],
});
