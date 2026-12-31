import { describe, expect, test } from "bun:test";
import ts from "typescript";
import { CHALLENGE_HARNESS, CHALLENGES } from "../src/data/challenges.js";
import { LESSONS } from "../src/data/lessons.js";
import { RECOMMENDED_TSCONFIG } from "../src/data/tsconfig.js";
import { HERO_SNIPPET } from "../src/components/Overview.jsx";
import { EXERCISES } from "../src/data/exercises.js";
import { MYSTERIES } from "../src/data/mysteries.js";
import { USAGE_PREVIEWS } from "../src/data/usagePreviews.js";

const COMPILER_OPTIONS = {
  strict: true,
  noUncheckedIndexedAccess: true,
  exactOptionalPropertyTypes: true,
  noImplicitOverride: true,
  noUnusedLocals: false,
  noEmit: true,
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  moduleDetection: ts.ModuleDetectionKind.Force,
  skipLibCheck: true,
};

function createVirtualProgram(filesMap) {
  const baseHost = ts.createCompilerHost(COMPILER_OPTIONS, true);
  const virtualPaths = new Map(filesMap);

  const host = {
    ...baseHost,
    fileExists(fileName) {
      if (virtualPaths.has(fileName)) return true;
      return baseHost.fileExists(fileName);
    },
    readFile(fileName) {
      if (virtualPaths.has(fileName)) return virtualPaths.get(fileName);
      return baseHost.readFile(fileName);
    },
    getSourceFile(fileName, languageVersion, onError, shouldCreateNewSourceFile) {
      if (virtualPaths.has(fileName)) {
        return ts.createSourceFile(fileName, virtualPaths.get(fileName), languageVersion, true);
      }
      return baseHost.getSourceFile(fileName, languageVersion, onError, shouldCreateNewSourceFile);
    },
    writeFile() {},
  };

  const rootNames = Array.from(virtualPaths.keys());
  const program = ts.createProgram(rootNames, COMPILER_OPTIONS, host);
  return { program, rootNames };
}

function formatDiagnostics(diagnostics) {
  return diagnostics
    .map(function (d) {
      const msg = ts.flattenDiagnosticMessageText(d.messageText, "\n");
      const pos =
        d.file && d.start !== undefined
          ? d.file.getLineAndCharacterOfPosition(d.start)
          : null;
      const loc = pos ? ` (line ${pos.line + 1}, col ${pos.character + 1})` : "";
      return `TS${d.code}${loc}: ${msg}`;
    })
    .join("\n");
}

function collectValidSamples() {
  const map = new Map();
  map.set("/virtual/overview-hero.ts", HERO_SNIPPET);
  for (let i = 0; i < LESSONS.length; i += 1) {
    const lesson = LESSONS[i];
    const id = String(lesson.id).padStart(2, "0");
    map.set(`/virtual/lesson-${id}-hero.ts`, lesson.hero);
    map.set(`/virtual/lesson-${id}-mystery.ts`, MYSTERIES[lesson.id].code);
    map.set(`/virtual/lesson-${id}-usage.ts`, USAGE_PREVIEWS[lesson.id].code);
    map.set(`/virtual/lesson-${id}-exercise-starter.ts`, EXERCISES[lesson.id].starter);
    map.set(`/virtual/lesson-${id}-exercise-solution.ts`, EXERCISES[lesson.id].solution);
    map.set(
      `/virtual/lesson-${id}-exercise-check.ts`,
      EXERCISES[lesson.id].solution + "\n" + EXERCISES[lesson.id].check
    );
    for (let s = 0; s < lesson.sections.length; s += 1) {
      const sec = lesson.sections[s];
      if (sec.code) {
        map.set(`/virtual/lesson-${id}-sec-${s + 1}.ts`, sec.code);
      }
    }
  }
  return map;
}

function collectBadSamples() {
  const entries = [];
  for (let i = 0; i < LESSONS.length; i += 1) {
    const lesson = LESSONS[i];
    const id = String(lesson.id).padStart(2, "0");
    for (let s = 0; s < lesson.sections.length; s += 1) {
      const sec = lesson.sections[s];
      if (sec.badCode) {
        entries.push({
          fileName: `/virtual/lesson-${id}-sec-${s + 1}-bad.ts`,
          code: sec.badCode.code,
          expectedCode: sec.badCode.error,
          label: `Lesson ${id} (${sec.heading})`,
        });
      }
    }
  }
  return entries;
}

function collectChallengeFiles() {
  const map = new Map();
  for (let i = 0; i < CHALLENGES.length; i += 1) {
    const challenge = CHALLENGES[i];
    const source = [CHALLENGE_HARNESS, challenge.solution, challenge.tests].join("\n\n");
    map.set(`/virtual/challenge-${challenge.id}.ts`, source);
  }
  return map;
}

describe("tsc compiler gate", function () {
  test("every lesson hero and valid section sample compiles with zero diagnostics", function () {
    const validFiles = collectValidSamples();
    expect(validFiles.size).toBeGreaterThanOrEqual(40);

    const { program, rootNames } = createVirtualProgram(validFiles);
    const failures = [];

    for (let i = 0; i < rootNames.length; i += 1) {
      const fileName = rootNames[i];
      const sf = program.getSourceFile(fileName);
      const diagnostics = ts.getPreEmitDiagnostics(program, sf);
      if (diagnostics.length > 0) {
        failures.push(`${fileName}\n${formatDiagnostics(diagnostics)}`);
      }
    }

    if (failures.length > 0) {
      throw new Error("Valid samples produced diagnostics:\n\n" + failures.join("\n\n"));
    }
    expect(failures.length).toBe(0);
  });

  test("every badCode sample fails with its expected TypeScript diagnostic code", function () {
    const badEntries = collectBadSamples();
    expect(badEntries.length).toBeGreaterThanOrEqual(12);

    const fileMap = new Map();
    for (let i = 0; i < badEntries.length; i += 1) {
      fileMap.set(badEntries[i].fileName, badEntries[i].code);
    }

    const { program } = createVirtualProgram(fileMap);
    const mismatches = [];

    for (let i = 0; i < badEntries.length; i += 1) {
      const entry = badEntries[i];
      const sf = program.getSourceFile(entry.fileName);
      const diagnostics = ts.getPreEmitDiagnostics(program, sf);
      const codes = diagnostics.map(function (d) {
        return d.code;
      });
      if (codes.indexOf(entry.expectedCode) === -1) {
        mismatches.push(
          `${entry.label}: expected TS${entry.expectedCode}, got [${codes.join(", ")}]\n${formatDiagnostics(diagnostics)}`
        );
      }
    }

    if (mismatches.length > 0) {
      throw new Error("badCode diagnostic mismatches:\n\n" + mismatches.join("\n\n"));
    }
    expect(mismatches.length).toBe(0);
  });

  test("every type challenge solution satisfies all Expect<Equal<...>> assertions with zero diagnostics", function () {
    const challengeFiles = collectChallengeFiles();
    expect(challengeFiles.size).toBe(8);

    const { program, rootNames } = createVirtualProgram(challengeFiles);
    const failures = [];

    for (let i = 0; i < rootNames.length; i += 1) {
      const fileName = rootNames[i];
      const sf = program.getSourceFile(fileName);
      const diagnostics = ts.getPreEmitDiagnostics(program, sf);
      if (diagnostics.length > 0) {
        failures.push(`${fileName}\n${formatDiagnostics(diagnostics)}`);
      }
    }

    if (failures.length > 0) {
      throw new Error("Challenge solutions produced diagnostics:\n\n" + failures.join("\n\n"));
    }
    expect(failures.length).toBe(0);
  });

  test("recommended tsconfig.json parses cleanly with tsc", function () {
    const parsed = ts.parseConfigFileTextToJson("tsconfig.json", RECOMMENDED_TSCONFIG);
    expect(parsed.error).toBeUndefined();
    const converted = ts.convertCompilerOptionsFromJson(parsed.config.compilerOptions, ".");
    expect(converted.errors.length).toBe(0);
    expect(converted.options.strict).toBe(true);
    expect(converted.options.noUncheckedIndexedAccess).toBe(true);
    expect(converted.options.exactOptionalPropertyTypes).toBe(true);
    expect(converted.options.noImplicitOverride).toBe(true);
  });
});
