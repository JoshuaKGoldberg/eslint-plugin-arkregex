import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-unused-capturing-group.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-unused-capturing-group", rule, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
/* exported regexp */
const regexp = regex("(\\d{4})-(\\d{2})-(\\d{2})");
const replaced = "2000-12-31".replace(regexp, "Date"); // "Date"
`,
			errors: [
				{
					column: 23,
					endColumn: 31,
					line: 4,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
/* exported regexp */
const regexp = regex("(?:\\d{4})-(\\d{2})-(\\d{2})");
const replaced = "2000-12-31".replace(regexp, "Date"); // "Date"
`,
						},
					],
				},
				{
					column: 32,
					endColumn: 40,
					line: 4,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
/* exported regexp */
const regexp = regex("(\\d{4})-(?:\\d{2})-(\\d{2})");
const replaced = "2000-12-31".replace(regexp, "Date"); // "Date"
`,
						},
					],
				},
				{
					column: 41,
					endColumn: 49,
					line: 4,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
/* exported regexp */
const regexp = regex("(\\d{4})-(\\d{2})-(?:\\d{2})");
const replaced = "2000-12-31".replace(regexp, "Date"); // "Date"
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(\\d{4})-(\\d{2})-(\\d{2})").test("2000-12-31"); // true
`,
			errors: [
				{
					column: 8,
					endColumn: 16,
					line: 3,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
regex("(?:\\d{4})-(\\d{2})-(\\d{2})").test("2000-12-31"); // true
`,
						},
					],
				},
				{
					column: 17,
					endColumn: 25,
					line: 3,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
regex("(\\d{4})-(?:\\d{2})-(\\d{2})").test("2000-12-31"); // true
`,
						},
					],
				},
				{
					column: 26,
					endColumn: 34,
					line: 3,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
regex("(\\d{4})-(\\d{2})-(?:\\d{2})").test("2000-12-31"); // true
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
"2000-12-31 2001-01-01".match(regex("(\\d{4})-(\\d{2})-(\\d{2})", "g")); // ["2000-12-31", "2001-01-01"]
`,
			errors: [
				{
					column: 38,
					endColumn: 46,
					line: 3,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
"2000-12-31 2001-01-01".match(regex("(?:\\d{4})-(\\d{2})-(\\d{2})", "g")); // ["2000-12-31", "2001-01-01"]
`,
						},
					],
				},
				{
					column: 47,
					endColumn: 55,
					line: 3,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
"2000-12-31 2001-01-01".match(regex("(\\d{4})-(?:\\d{2})-(\\d{2})", "g")); // ["2000-12-31", "2001-01-01"]
`,
						},
					],
				},
				{
					column: 56,
					endColumn: 64,
					line: 3,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
"2000-12-31 2001-01-01".match(regex("(\\d{4})-(\\d{2})-(?:\\d{2})", "g")); // ["2000-12-31", "2001-01-01"]
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
"2000-12-31".search(regex("(\\d{4})-(\\d{2})-(\\d{2})")); // 0
`,
			errors: [
				{
					column: 28,
					endColumn: 36,
					line: 3,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
"2000-12-31".search(regex("(?:\\d{4})-(\\d{2})-(\\d{2})")); // 0
`,
						},
					],
				},
				{
					column: 37,
					endColumn: 45,
					line: 3,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
"2000-12-31".search(regex("(\\d{4})-(?:\\d{2})-(\\d{2})")); // 0
`,
						},
					],
				},
				{
					column: 46,
					endColumn: 54,
					line: 3,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
"2000-12-31".search(regex("(\\d{4})-(\\d{2})-(?:\\d{2})")); // 0
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
var replaced = "2000-12-31".replace(
	regex("(\\\\d{4})-(\\\\d{2})-(\\\\d{2})"),
	(_, y, m) => \`\${y}/\${m}\`,
);
`,
			errors: [
				{
					column: 27,
					endColumn: 35,
					line: 4,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: `
import { regex } from "arkregex";
var replaced = "2000-12-31".replace(
	regex("(\\\\d{4})-(\\\\d{2})-(?:\\\\d{2})"),
	(_, y, m) => \`\${y}/\${m}\`,
);
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
var replaced = "2000-12-31".replace(
	regex("(\\d{4})-(\\d{2})-(\\d{2})"),
	"$4/$5/$6",
);
var replaced = "2000-12-31".replace(
	regex("(?<y>\\d{4})-(?<m>\\d{2})-(?<d>\\d{2})", "u"),
	"$<yy>/$<mm>/$<dd>",
);
`,
			errors: [
				{
					column: 9,
					endColumn: 17,
					line: 4,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
var replaced = "2000-12-31".replace(
	regex("(?:\\d{4})-(\\d{2})-(\\d{2})"),
	"$4/$5/$6",
);
var replaced = "2000-12-31".replace(
	regex("(?<y>\\d{4})-(?<m>\\d{2})-(?<d>\\d{2})", "u"),
	"$<yy>/$<mm>/$<dd>",
);
`,
						},
					],
				},
				{
					column: 18,
					endColumn: 26,
					line: 4,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
var replaced = "2000-12-31".replace(
	regex("(\\d{4})-(?:\\d{2})-(\\d{2})"),
	"$4/$5/$6",
);
var replaced = "2000-12-31".replace(
	regex("(?<y>\\d{4})-(?<m>\\d{2})-(?<d>\\d{2})", "u"),
	"$<yy>/$<mm>/$<dd>",
);
`,
						},
					],
				},
				{
					column: 27,
					endColumn: 35,
					line: 4,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
var replaced = "2000-12-31".replace(
	regex("(\\d{4})-(\\d{2})-(?:\\d{2})"),
	"$4/$5/$6",
);
var replaced = "2000-12-31".replace(
	regex("(?<y>\\d{4})-(?<m>\\d{2})-(?<d>\\d{2})", "u"),
	"$<yy>/$<mm>/$<dd>",
);
`,
						},
					],
				},
				{
					column: 9,
					endColumn: 21,
					line: 8,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
var replaced = "2000-12-31".replace(
	regex("(\\d{4})-(\\d{2})-(\\d{2})"),
	"$4/$5/$6",
);
var replaced = "2000-12-31".replace(
	regex("(?:\\d{4})-(?<m>\\d{2})-(?<d>\\d{2})", "u"),
	"$<yy>/$<mm>/$<dd>",
);
`,
						},
					],
				},
				{
					column: 22,
					endColumn: 34,
					line: 8,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
var replaced = "2000-12-31".replace(
	regex("(\\d{4})-(\\d{2})-(\\d{2})"),
	"$4/$5/$6",
);
var replaced = "2000-12-31".replace(
	regex("(?<y>\\d{4})-(?:\\d{2})-(?<d>\\d{2})", "u"),
	"$<yy>/$<mm>/$<dd>",
);
`,
						},
					],
				},
				{
					column: 35,
					endColumn: 47,
					line: 8,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
var replaced = "2000-12-31".replace(
	regex("(\\d{4})-(\\d{2})-(\\d{2})"),
	"$4/$5/$6",
);
var replaced = "2000-12-31".replace(
	regex("(?<y>\\d{4})-(?<m>\\d{2})-(?:\\d{2})", "u"),
	"$<yy>/$<mm>/$<dd>",
);
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
var replaced = "2000-12-31".replaceAll(
	regex("(\\d{4})-(\\d{2})-(\\d{2})", "g"),
	"foo",
);
`,
			errors: [
				{
					column: 9,
					endColumn: 17,
					line: 4,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
var replaced = "2000-12-31".replaceAll(
	regex("(?:\\d{4})-(\\d{2})-(\\d{2})", "g"),
	"foo",
);
`,
						},
					],
				},
				{
					column: 18,
					endColumn: 26,
					line: 4,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
var replaced = "2000-12-31".replaceAll(
	regex("(\\d{4})-(?:\\d{2})-(\\d{2})", "g"),
	"foo",
);
`,
						},
					],
				},
				{
					column: 27,
					endColumn: 35,
					line: 4,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
var replaced = "2000-12-31".replaceAll(
	regex("(\\d{4})-(\\d{2})-(?:\\d{2})", "g"),
	"foo",
);
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
var index = "2000-12-31 2000-12-31".search(
	regex("(\\d{4})-(\\d{2})-(\\d{2}) \\1-\\2-\\2"),
);
`,
			errors: [
				{
					column: 27,
					endColumn: 35,
					line: 4,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
var index = "2000-12-31 2000-12-31".search(
	regex("(\\d{4})-(\\d{2})-(?:\\d{2}) \\1-\\2-\\2"),
);
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
var index = "2000-12-31 2000-12-31".search(
	regex("(?<y>\\d{4})-(?<m>\\d{2})-(?<d>\\d{2}) \\k<y>-\\k<d>-\\k<d>"),
);
`,
			errors: [
				{
					column: 22,
					endColumn: 34,
					line: 4,
					messageId: "unusedCapturingGroup",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
var matches = "2000-12-31".match(regex("(\\d{4})-(\\d{2})-(\\d{2})"));
var y = matches[1]; // "2000"
var m = matches[2]; // "12"
// var d = matches[3] // "31"
`,
			errors: [
				{
					column: 59,
					endColumn: 67,
					line: 3,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
var matches = "2000-12-31".match(regex("(\\d{4})-(\\d{2})-(?:\\d{2})"));
var y = matches[1]; // "2000"
var m = matches[2]; // "12"
// var d = matches[3] // "31"
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const groups = "2000-12-31".match(
	regex("(?<y>\\d{4})-(?<m>\\d{2})-(?<d>\\d{2})"),
).groups;
const y = groups.y; // "2000"
const d = groups.d; // "31"
`,
			errors: [
				{
					column: 22,
					endColumn: 34,
					line: 4,
					messageId: "unusedCapturingGroup",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const { groups } = "2000-12-31".match(
	regex("(?<y>\\d{4})-(?<m>\\d{2})-(?<d>\\d{2})"),
);
const y = groups.y; // "2000"
const d = groups.d; // "31"
`,
			errors: [
				{
					column: 22,
					endColumn: 34,
					line: 4,
					messageId: "unusedCapturingGroup",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const {
	groups: { y, d },
} = "2000-12-31".match(regex("(?<y>\\d{4})-(?<m>\\d{2})-(?<d>\\d{2})"));
`,
			errors: [
				{
					column: 44,
					endColumn: 56,
					line: 5,
					messageId: "unusedCapturingGroup",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const { y, m } = "2000-12-31".match(
	regex("(?<y>\\d{4})-(?<m>\\d{2})-(?<d>\\d{2})"),
)["groups"];
`,
			errors: [
				{
					column: 35,
					endColumn: 47,
					line: 4,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
const { y, m } = "2000-12-31".match(
	regex("(?<y>\\d{4})-(?<m>\\d{2})-(?:\\d{2})"),
)["groups"];
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const { groups: { m, d } = {} } = "2000-12-31".match(
	regex("(?<y>\\d{4})-(?<m>\\d{2})-(?<d>\\d{2})"),
);
`,
			errors: [
				{
					column: 9,
					endColumn: 21,
					line: 4,
					messageId: "unusedCapturingGroup",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const { ["groups"]: { m, d } = {} } = "2000-12-31".match(
	regex("(?<y>\\d{4})-(?<m>\\d{2})-(?<d>\\d{2})"),
);
`,
			errors: [
				{
					column: 9,
					endColumn: 21,
					line: 4,
					messageId: "unusedCapturingGroup",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
for (const matches of "2000-12-31 2000-12-31".matchAll(
	regex("(\\d{4})-(\\d{2})-(\\d{2})", "g"),
)) {
	var y = matches[1]; // "2000"
	// var m = matches[2] // "12"
	// var d = matches[3] // "31"
}
`,
			errors: [
				{
					column: 18,
					endColumn: 26,
					line: 4,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
for (const matches of "2000-12-31 2000-12-31".matchAll(
	regex("(\\d{4})-(?:\\d{2})-(\\d{2})", "g"),
)) {
	var y = matches[1]; // "2000"
	// var m = matches[2] // "12"
	// var d = matches[3] // "31"
}
`,
						},
					],
				},
				{
					column: 27,
					endColumn: 35,
					line: 4,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
for (const matches of "2000-12-31 2000-12-31".matchAll(
	regex("(\\d{4})-(\\d{2})-(?:\\d{2})", "g"),
)) {
	var y = matches[1]; // "2000"
	// var m = matches[2] // "12"
	// var d = matches[3] // "31"
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const re = "2000-12-31 2000-12-31".matchAll(
	regex("(?<y>\\d{4})-(?<m>\\d{2})-(?<d>\\d{2})", "g"),
);
for (const matches of re) {
	var y = matches[1]; // "2000"
	var m = matches.groups.m; // "12"
	// var d = matches[3] // "31"
}
`,
			errors: [
				{
					column: 35,
					endColumn: 47,
					line: 4,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
const re = "2000-12-31 2000-12-31".matchAll(
	regex("(?<y>\\d{4})-(?<m>\\d{2})-(?:\\d{2})", "g"),
);
for (const matches of re) {
	var y = matches[1]; // "2000"
	var m = matches.groups.m; // "12"
	// var d = matches[3] // "31"
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
let re;
re = "2000-12-31 2000-12-31".matchAll(
	regex("(?<y>\\d{4})-(?<m>\\d{2})-(?<d>\\d{2})", "g"),
);
for (const matches of re) {
	var y = matches[1]; // "2000"
	var m = matches.groups.m; // "12"
	// var d = matches[3] // "31"
}
`,
			errors: [
				{
					column: 35,
					endColumn: 47,
					line: 5,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
let re;
re = "2000-12-31 2000-12-31".matchAll(
	regex("(?<y>\\d{4})-(?<m>\\d{2})-(?:\\d{2})", "g"),
);
for (const matches of re) {
	var y = matches[1]; // "2000"
	var m = matches.groups.m; // "12"
	// var d = matches[3] // "31"
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
let re;
re = "2000-12-31 2000-12-31".matchAll(
	regex("(?<y>\\d{4})-(?<m>\\d{2})-(\\d{2})", "g"),
);
for (const matches of re) {
	var y = matches[1]; // "2000"
	const { ...groups } = matches.groups;
	var m = groups.m; // "12"
	// var d = matches[3] // "31"
}
`,
			errors: [
				{
					column: 35,
					endColumn: 43,
					line: 5,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
let re;
re = "2000-12-31 2000-12-31".matchAll(
	regex("(?<y>\\d{4})-(?<m>\\d{2})-(?:\\d{2})", "g"),
);
for (const matches of re) {
	var y = matches[1]; // "2000"
	const { ...groups } = matches.groups;
	var m = groups.m; // "12"
	// var d = matches[3] // "31"
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const result = [
	..."2000-12-31 2000-12-31".matchAll(
		regex("(?<y>\\d{4})-(?<m>\\d{2})-(\\d{2})", "g"),
	),
];
for (const matches of result) {
	var y = matches[1]; // "2000"
	var m = matches.groups.m; // "12"
	// var d = matches[3] // "31"
}
`,
			errors: [
				{
					column: 36,
					endColumn: 44,
					line: 5,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
const result = [
	..."2000-12-31 2000-12-31".matchAll(
		regex("(?<y>\\d{4})-(?<m>\\d{2})-(?:\\d{2})", "g"),
	),
];
for (const matches of result) {
	var y = matches[1]; // "2000"
	var m = matches.groups.m; // "12"
	// var d = matches[3] // "31"
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const result = [
	{ 1: 2000, groups: { m: 12 } },
	..."2000-12-31 2000-12-31".matchAll(
		regex("(?<y>\\d{4})-(?<m>\\d{2})-(\\d{2})", "g"),
	),
	..."2000/12/31 2000/12/31".matchAll(
		regex("(?<y>\\d{4})\\/(?<m>\\d{2})\\/(?<d>\\d{2})", "g"),
	),
];
for (const matches of result) {
	var y = matches[1];
	var m = matches.groups.m;
	// var d = matches[3]
}
`,
			errors: [
				{
					column: 36,
					endColumn: 44,
					line: 6,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
const result = [
	{ 1: 2000, groups: { m: 12 } },
	..."2000-12-31 2000-12-31".matchAll(
		regex("(?<y>\\d{4})-(?<m>\\d{2})-(?:\\d{2})", "g"),
	),
	..."2000/12/31 2000/12/31".matchAll(
		regex("(?<y>\\d{4})\\/(?<m>\\d{2})\\/(?<d>\\d{2})", "g"),
	),
];
for (const matches of result) {
	var y = matches[1];
	var m = matches.groups.m;
	// var d = matches[3]
}
`,
						},
					],
				},
				{
					column: 40,
					endColumn: 52,
					line: 9,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
const result = [
	{ 1: 2000, groups: { m: 12 } },
	..."2000-12-31 2000-12-31".matchAll(
		regex("(?<y>\\d{4})-(?<m>\\d{2})-(\\d{2})", "g"),
	),
	..."2000/12/31 2000/12/31".matchAll(
		regex("(?<y>\\d{4})\\/(?<m>\\d{2})\\/(?:\\d{2})", "g"),
	),
];
for (const matches of result) {
	var y = matches[1];
	var m = matches.groups.m;
	// var d = matches[3]
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
var isDate = regex("(\\d{4})-(\\d{2})-(\\d{2})").test(foo);
`,
			errors: [
				{
					column: 21,
					endColumn: 29,
					line: 3,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
var isDate = regex("(?:\\d{4})-(\\d{2})-(\\d{2})").test(foo);
`,
						},
					],
				},
				{
					column: 30,
					endColumn: 38,
					line: 3,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
var isDate = regex("(\\d{4})-(?:\\d{2})-(\\d{2})").test(foo);
`,
						},
					],
				},
				{
					column: 39,
					endColumn: 47,
					line: 3,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
var isDate = regex("(\\d{4})-(\\d{2})-(?:\\d{2})").test(foo);
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const regexp = regex("(?<y>\\d{4})-(?<m>\\d{2})-(?<d>\\d{2})");
let re;
while ((re = regexp.exec(foo))) {
	const y = re.groups.y;
	// const m = re.groups.m
	const d = re.groups.d;
}
`,
			errors: [
				{
					column: 36,
					endColumn: 48,
					line: 3,
					messageId: "unusedCapturingGroup",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const regexp = regex("(\\d{4})-(\\d{2})-(\\d{2})");
let re;
while ((re = regexp.exec(foo))) {
	const [, y, m] = re;
}
`,
			errors: [
				{
					column: 41,
					endColumn: 49,
					line: 3,
					messageId: "unusedCapturingGroup",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
"str".replace(regex("(?<foo>\\w+)"), () => {});
`,
			errors: [
				{
					column: 22,
					endColumn: 34,
					line: 3,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
"str".replace(regex("(?:\\w+)"), () => {});
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
"2000-12-31".replace(regex("(\\d{4})-(\\d{2})-(\\d{2})"), "Date");
`,
			errors: [
				{
					column: 29,
					endColumn: 37,
					line: 3,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
"2000-12-31".replace(regex("(?:\\d{4})-(\\d{2})-(\\d{2})"), "Date");
`,
						},
					],
				},
				{
					column: 38,
					endColumn: 46,
					line: 3,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
"2000-12-31".replace(regex("(\\d{4})-(?:\\d{2})-(\\d{2})"), "Date");
`,
						},
					],
				},
				{
					column: 47,
					endColumn: 55,
					line: 3,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
"2000-12-31".replace(regex("(\\d{4})-(\\d{2})-(?:\\d{2})"), "Date");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
"2000-12-31".replace(regex("(\\d{4})-(\\d{2})-(\\d{2})"), "$1/$2"); // "2000/12"
`,
			errors: [
				{
					column: 47,
					endColumn: 55,
					line: 3,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
"2000-12-31".replace(regex("(\\d{4})-(\\d{2})-(?:\\d{2})"), "$1/$2"); // "2000/12"
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
"2000-12-31".replace(
	regex("(?<y>\\d{4})-(?<m>\\d{2})-(?<d>\\d{2})", "u"),
	"$<y>/$<m>",
); // "2000/12"
`,
			errors: [
				{
					column: 35,
					endColumn: 47,
					line: 4,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
"2000-12-31".replace(
	regex("(?<y>\\d{4})-(?<m>\\d{2})-(?:\\d{2})", "u"),
	"$<y>/$<m>",
); // "2000/12"
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
const bs = [..."abc_abc".matchAll(regex("a(b)", "g"))].map((m) => m[0]);
`,
			errors: [
				{
					column: 43,
					endColumn: 46,
					line: 3,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: `
import { regex } from "arkregex";
const bs = [..."abc_abc".matchAll(regex("a(?:b)", "g"))].map((m) => m[0]);
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
const bs = "abc_abc"
	.matchAll(regex("a(b)", "g"))
	.toArray()
	.map((m) => m[0]);
`,
			errors: [
				{
					column: 20,
					endColumn: 23,
					line: 4,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: `
import { regex } from "arkregex";
const bs = "abc_abc"
	.matchAll(regex("a(?:b)", "g"))
	.toArray()
	.map((m) => m[0]);
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
const bs = "abc_abc"
	.matchAll(regex("a(b)", "g"))
	.take(2)
	.map((m) => m[0]);
`,
			errors: [
				{
					column: 20,
					endColumn: 23,
					line: 4,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: `
import { regex } from "arkregex";
const bs = "abc_abc"
	.matchAll(regex("a(?:b)", "g"))
	.take(2)
	.map((m) => m[0]);
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
[..."abc_abc".matchAll(regex("a(b)(c)", "g"))].forEach((m) =>
	console.log(m[1]),
);
`,
			errors: [
				{
					column: 35,
					endColumn: 38,
					line: 3,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: `
import { regex } from "arkregex";
[..."abc_abc".matchAll(regex("a(b)(?:c)", "g"))].forEach((m) =>
	console.log(m[1]),
);
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
const filtered = [
	..."abc_abc_abb_acc".matchAll(regex("(?<a>.)(?<b>.)(?<c>.)", "g")),
].filter((m) => m.groups.b === m.groups.c);
console.log(filtered[0].groups.b);
`,
			errors: [
				{
					column: 39,
					endColumn: 46,
					line: 4,
					messageId: "unusedCapturingGroup",
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
const filtered = [
	..."abc_abc_abb_acc".matchAll(regex("(?<a>.)(?<b>.)(?<c>.)", "g")),
].filter((m) => m.groups.a === m.groups.c);
console.log(filtered[0].groups.a);
`,
			errors: [
				{
					column: 46,
					endColumn: 53,
					line: 4,
					messageId: "unusedCapturingGroup",
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
const element = [
	..."abc_abc_abb_acc".matchAll(regex("(?<a>.)(?<b>.)(?<c>.)", "g")),
].find((m) => m.groups.a === m.groups.c);
console.log(element.groups.a);
`,
			errors: [
				{
					column: 46,
					endColumn: 53,
					line: 4,
					messageId: "unusedCapturingGroup",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const text = "Lorem ipsum dolor sit amet";
const replaced = text.replace(
	regex("([\\q{Lorem|ipsum}])", "gv"),
	"**Lorem ipsum**",
);
`,
			errors: [
				{
					column: 9,
					endColumn: 29,
					line: 5,
					messageId: "unusedCapturingGroup",
					suggestions: [
						{
							messageId: "makeNonCapturing",
							output: String.raw`
import { regex } from "arkregex";
const text = "Lorem ipsum dolor sit amet";
const replaced = text.replace(
	regex("(?:[\\q{Lorem|ipsum}])", "gv"),
	"**Lorem ipsum**",
);
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
const re = regex("(foo)", "d");
console.log(re.exec("foo").indices[2]);
`,
			errors: [
				{
					column: 19,
					endColumn: 24,
					line: 3,
					messageId: "unusedCapturingGroup",
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
const re = regex("(?<f>foo)", "d");
console.log(re.exec("foo").indices.groups.x);
`,
			errors: [
				{
					column: 19,
					endColumn: 28,
					line: 3,
					messageId: "unusedCapturingGroup",
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("((?<name>a))").test(value);
`,
			errors: [
				{
					column: 8,
					endColumn: 20,
					line: 3,
					messageId: "unusedCapturingGroup",
				},
			],
			options: [{ allowNamed: true }],
		},
	],
	valid: [
		// Groups can still be used after their match is copied
		`
import { regex } from "arkregex";
const match = regex("(a)b").exec(value);
const [all] = [...match];
use(match[1]);
`,
		`
import { regex } from "arkregex";
const match = regex("(a)b").exec(value);
const copy = { ...match };
use(copy[0], match[1]);
`,
		`
import { regex } from "arkregex";
const computed = \`---\\n\${Object.keys(fileIntro)
	.map((key) => \`\${key}: \${yamlValue(fileIntro[key])}\`)
	.join("\\n")}\\n---\\n\`;

const fileIntroPattern = regex("^---\\\\n(.*\\\\n)+---\\\\n*", "gu");

if (fileIntroPattern.test(this.content)) {
	this.content = this.content.replace(fileIntroPattern, computed);
} else {
	this.content = \`\${computed}\${this.content.trim()}\\n\`;
}
`,
		String.raw`
import { regex } from "arkregex";
var replaced = "2000-12-31".replace(
	regex("(\\d{4})-(\\d{2})-(\\d{2})"),
	"$1/$2/$3",
); // "2000/12/31"
var replaced = "2000-12-31".replace(
	regex("(?<y>\\d{4})-(?<m>\\d{2})-(?<d>\\d{2})", "u"),
	"$<y>/$<m>/$<d>",
); // "2000/12/31"

var isDate = regex("(?:\\d{4})-(?:\\d{2})-(?:\\d{2})").test("2000-12-31"); // true

var matches = "2000-12-31 2001-01-01".match(
	regex("(\\d{4})-(\\d{2})-(\\d{2})"),
);
var y = matches[1]; // "2000"
var m = matches[2]; // "12"
var d = matches[3]; // "31"

var index = "2000-12-31".search(regex("(?:\\d{4})-(?:\\d{2})-(?:\\d{2})")); // 0
`,
		`
import { regex } from "arkregex";
var replaced = "2000-12-31".replace(
	regex("(\\\\d{4})-(\\\\d{2})-(\\\\d{2})"),
	(_, y, m, d) => \`\${y}/\${m}/\${d}\`,
);
`,
		String.raw`
import { regex } from "arkregex";
// var replaced = '2000-12-31'.replace(/(\d{4})-(\d{2})-(\d{2})/, '$1/$2')
var replaced = "2000-12-31".replace(regex("\\d{4}-\\d{2}-\\d{2}"), "$1/$2");
var replaced = (20001231).replace(regex("(\\d{4})-(\\d{2})-(\\d{2})"), "$1/$2");
var replaced = "2000-12-31".replace(unknown, "$1/$2");
var replaced = "2000-12-31".repl(regex("(\\d{4})-(\\d{2})-(\\d{2})"), "$1/$2");

// var isDate = /(\d{4})-(\d{2})-(\d{2})/.test('2000-12-31')

// var matches = '2000-12-31 2001-01-01'.match(/(\d{4})-(\d{2})-(\d{2})/g)
var matches = "2000-12-31 2001-01-01".match(regex("\\d{4}-\\d{2}-\\d{2}", "g"));
var matches = "2000-12-31 2001-01-01".match(unknown);
var matches = (20001231).match(regex("(\\d{4})-(\\d{2})-(\\d{2})", "g"));

// var index = '2000-12-31'.search(/(\d{4})-(\d{2})-(\d{2})/)
var index = "2000-12-31".search(regex("\\d{4}-\\d{2}-\\d{2}"));
var index = "2000-12-31".search(unknown);
var index = (20001231).search(regex("(\\d{4})-(\\d{2})-(\\d{2})"));
`,
		`
import { regex } from "arkregex";
var replaced = "2000-12-31".replace(
	regex("(?<y>\\\\d{4})-(?<m>\\\\d{2})-(?<d>\\\\d{2})"),
	(_, y, m, ...d) => \`\${y}/\${m}/\${d}\`,
);
`,
		String.raw`
import { regex } from "arkregex";
const regexp = regex("(?<y>\\d{4})-(?<m>\\d{2})-(?<d>\\d{2})");
let re;
while ((re = regexp.exec("2000-12-31 2001-01-01"))) {
	const y = re.groups.y; // "2000"
	const m = re.groups.m; // "12"
	const d = re.groups.d; // "31"
}
`,
		String.raw`
import { regex } from "arkregex";
const {
	groups: { ...ymd },
} = "2000-12-31".match(regex("(?<y>\\d{4})-(?<m>\\d{2})-(?<d>\\d{2})"));
`,
		String.raw`
import { regex } from "arkregex";
for (const matches of "2000-12-31 2000-12-31".matchAll(
	regex("(\\d{4})-(\\d{2})-(\\d{2})", "g"),
)) {
	var y = matches[1]; // "2000"
	var m = matches[2]; // "12"
	var d = matches[3]; // "31"
}
`,
		String.raw`
import { regex } from "arkregex";
const s = "2000-12-31 2000-12-31";
const reg = regex("(?<y>\\d{4})-(?<m>\\d{2})-(?<d>\\d{2})", "g");
if (reg.test(s)) {
	s.replace(reg, "$<y>/$<m>/$<d>");
}
`,
		String.raw`
import { regex } from "arkregex";
const reg = regex("(?<y>\\d{4})-(?<m>\\d{2})-(?<d>\\d{2})", "g");
"2000-12-31 2000-12-31".replace(reg, "$<y>/$<m>");
"2000-12-31 2000-12-31".replace(reg, "$<m>/$<d>");
`,
		`
import { regex } from "arkregex";
const reg = regex(",");
"a,b,c".split(reg);
`,
		`
import { regex } from "arkregex";
const reg = regex("(,)");
"a,b,c".split(reg);
`,
		`
import { regex } from "arkregex";
var replaced = "2000-12-31".replace(
	regex("(?<y>\\\\d{4})-(?<m>\\\\d{2})-(?<d>\\\\d{2})"),
	(_, y, m, d) => \`\${y}/\${m}/\${d}\`,
);
`,
		`
import { regex } from "arkregex";
var replaced = "2000-12-31".replace(
	regex("(?<y>\\\\d{4})-(?<m>\\\\d{2})-(?<d>\\\\d{2})"),
	function (_, y, m, d) {
		return \`\${y}/\${m}/\${d}\`;
	},
);
`,
		`
import { regex } from "arkregex";
var replaced = "2000-12-31".replaceAll(
	regex("(?<y>\\\\d{4})-(?<m>\\\\d{2})-(?<d>\\\\d{2})", "g"),
	(_, y, m, d) => \`\${y}/\${m}/\${d}\`,
);
`,
		`
import { regex } from "arkregex";
var replaced = "2000-12-31".replace(
	regex("(?<y>\\\\d{4})-(?<m>\\\\d{2})-(?<d>\\\\d{2})"),
	(_, y, m, d, o, s, g) => \`\${g.y}/\${g.m}/\${g.d}\`,
);
`,
		String.raw`
import { regex } from "arkregex";
"2000-12-31".replace(
	regex("(?<y>\\d{4})-(?<m>\\d{2})-(?<d>\\d{2})", "u"),
	"$1/$2/$3",
); // "2000/12/31"
`,
		String.raw`
import { regex } from "arkregex";
const [, y, m, d] = "2000-12-31".match(
	regex("(?<y>\\d{4})-(?<m>\\d{2})-(?<d>\\d{2})"),
);
`,
		`
import { regex } from "arkregex";
const string = "foo:abc,bar:def".replace(
	regex("foo:(?<foo>\\\\w+),bar:(?<bar>\\\\w+)"),
	(...args) => {
		const { foo, bar } = args.at(-1);
		return \`\${bar},\${foo}\`;
	},
);
`,
		String.raw`
import { regex } from "arkregex";
const regexp = regex("(?<y>\\d{4})-(?<m>\\d{2})-(?<d>\\d{2})");
let match;
while ((match = regexp.exec(foo))) {
	const m = [...match];
}
`,
		String.raw`
import { regex } from "arkregex";
const matches = [
	..."2000-12-31 2000-12-31".matchAll(regex("(\\d{4})-(\\d{2})-(\\d{2})", "g")),
];
`,
		`
import { regex } from "arkregex";
console.log("asd".matchAll(regex("as(d)", "gu")).toArray());
`,
		`
import { regex } from "arkregex";
const bs = "abc_abc"
	.matchAll(regex("a(b)", "g"))
	.toArray()
	.map((m) => m[1]);
`,
		`
import { regex } from "arkregex";
for (const m of "abc_abc".matchAll(regex("a(b)(c)", "g")).take(2))
	console.log(m[1], m[2]);
`,
		`
import { regex } from "arkregex";
"abc_abc"
	.matchAll(regex("a(b)(c)", "g"))
	.drop(1)
	.toArray()
	.forEach((m) => console.log(m[1], m[2]));
`,
		`
import { regex } from "arkregex";
const bs = [..."abc_abc".matchAll(regex("a(b)", "g"))].map((m) => m[1]);
`,
		`
import { regex } from "arkregex";
[..."abc_abc".matchAll(regex("a(b)(c)", "g"))].forEach((m) =>
	console.log(m[1], m[2]),
);
`,
		`
import { regex } from "arkregex";
const filtered = [
	..."abc_abc_abb_acc".matchAll(regex("(?<a>.)(?<b>.)(?<c>.)", "g")),
].filter((m) => m.groups.b === m.groups.c);
console.log(filtered[0].groups.a);
`,
		`
import { regex } from "arkregex";
const element = [
	..."abc_abc_abb_acc".matchAll(regex("(?<a>.)(?<b>.)(?<c>.)", "g")),
].find((m) => m.groups.b === m.groups.c);
console.log(element.groups.a);
`,
		String.raw`
import { regex } from "arkregex";
const text = "Lorem ipsum dolor sit amet";
const replaced = text.replace(regex("([\\q{Lorem|ipsum}])", "vg"), "**$1**");
`,
		`
import { regex } from "arkregex";
const re = regex("(foo)", "d");
console.log(re.exec("foo").indices[1]);
`,
		`
import { regex } from "arkregex";
const re = regex("(?<f>foo)", "d");
console.log(re.exec("foo").indices.groups.f);
`,
		`
import { regex } from "arkregex";
const re = regex("(foo)", "d");
console.log(re.exec("foo").indices[unknown]);
`,
		{
			code: String.raw`
import { regex } from "arkregex";
const REGEX_SEMANTIC_VERSION = regex(
	"(?<majorVersion>\\d+)\\.(?<minorVersion>\\d+)\\.(?<patchVersion>\\d+)(?:-(?<suffix>.+))?",
);
`,
			options: [{ allowNamed: true }],
		},
		`
import { regex } from "arkregex";
const match = regex("(a)").exec(value);
if (match) {
	console.log(match[index]);
}
`,
		`
import { regex } from "arkregex";
value.split(regex("(a)"));
`,
		// Anything could be read by a name that isn't an index
		`
import { regex } from "arkregex";
console.log(regex("(a)").exec(value)["nope"]);
`,
	],
});
