import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import type { Plugin } from 'vite';

const execFileAsync = promisify(execFile);

interface RunJavaRequest {
  code?: string;
  mode?: 'compile_test' | 'submit' | 'custom';
  customInput?: string;
}

interface TestCaseSpec {
  name: string;
  times: number[][];
  n: number;
  k: number;
  expected: number;
  isHidden?: boolean;
}

export interface TestCaseResult {
  name: string;
  passed: boolean;
  input: string;
  expectedOutput?: string;
  actualOutput: string;
  stdout: string;
  error?: string;
  durationMs: number;
  isHidden?: boolean;
}

export interface RunJavaResponse {
  status: 'success' | 'compile_error' | 'runtime_error' | 'error';
  compileOutput?: string;
  javaVersion?: string;
  executionTimeMs: number;
  results: TestCaseResult[];
  passedCount: number;
  totalCount: number;
}

const SAMPLE_CASES: TestCaseSpec[] = [
  {
    name: 'Test Case 1',
    times: [
      [2, 1, 1],
      [2, 3, 1],
      [3, 4, 1],
    ],
    n: 4,
    k: 2,
    expected: 2,
  },
  {
    name: 'Test Case 2',
    times: [[1, 2, 1]],
    n: 2,
    k: 1,
    expected: 1,
  },
];

const ALL_CASES: TestCaseSpec[] = [
  ...SAMPLE_CASES,
  {
    name: 'Test Case 3 (Hidden)',
    times: [[1, 2, 1]],
    n: 2,
    k: 2,
    expected: -1,
    isHidden: true,
  },
  {
    name: 'Test Case 4 (Hidden)',
    times: [
      [1, 2, 1],
      [2, 3, 2],
      [1, 3, 4],
    ],
    n: 3,
    k: 1,
    expected: 3,
    isHidden: true,
  },
];

function formatCaseInput(tc: Pick<TestCaseSpec, 'times' | 'n' | 'k'>): string {
  return `times = ${JSON.stringify(tc.times)}, n = ${tc.n}, k = ${tc.k}`;
}

function parseCustomNetworkInput(raw: string): { times: number[][]; n: number; k: number } {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('Custom input is empty. Example: times = [[2,1,1],[2,3,1],[3,4,1]], n = 4, k = 2');
  }

  // Match "times = [[...]], n = 4, k = 2" style
  const arrayMatch = trimmed.match(/\[[\s\S]*\]/);
  if (arrayMatch) {
    const parsedTimes = JSON.parse(arrayMatch[0]) as unknown;
    if (!Array.isArray(parsedTimes)) {
      throw new Error('Invalid edges array format.');
    }
    const times = parsedTimes.map((row) => {
      if (!Array.isArray(row) || row.length !== 3 || row.some((v) => typeof v !== 'number')) {
        throw new Error('Each edge must be [u, v, w].');
      }
      return row as number[];
    });

    const remainder = trimmed.slice((arrayMatch.index ?? 0) + arrayMatch[0].length);
    const nMatch = remainder.match(/n\s*=\s*(-?\d+)/i);
    const kMatch = remainder.match(/k\s*=\s*(-?\d+)/i);

    let n: number;
    let k: number;
    if (nMatch && kMatch) {
      n = Number(nMatch[1]);
      k = Number(kMatch[1]);
    } else {
      const nums = remainder.match(/-?\d+/g);
      if (!nums || nums.length < 2) {
        throw new Error('Please provide both n and k after the edges array.');
      }
      n = Number(nums[0]);
      k = Number(nums[1]);
    }

    return { times, n, k };
  }

  throw new Error('Could not parse custom input. Expected format: times = [[2,1,1],[2,3,1],[3,4,1]], n = 4, k = 2');
}

function buildDriverSource(): string {
  return `import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

public class MettlDriver {
    public static void main(String[] args) throws Exception {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) {
            return;
        }
        int numCases = sc.nextInt();
        PrintStream origOut = System.out;
        Base64.Encoder b64 = Base64.getEncoder();

        for (int c = 0; c < numCases; c++) {
            int m = sc.nextInt();
            int[][] times = new int[m][3];
            for (int i = 0; i < m; i++) {
                times[i][0] = sc.nextInt();
                times[i][1] = sc.nextInt();
                times[i][2] = sc.nextInt();
            }
            int n = sc.nextInt();
            int k = sc.nextInt();

            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            PrintStream capture = new PrintStream(baos, true, StandardCharsets.UTF_8);
            System.setOut(capture);

            long startNs = System.nanoTime();
            boolean ok = true;
            String payload;
            try {
                UserMainCode solver = new UserMainCode();
                int result = solver.networkDelayTime(times, n, k);
                payload = String.valueOf(result);
            } catch (Throwable t) {
                ok = false;
                String msg = t.getClass().getName() + (t.getMessage() != null ? ": " + t.getMessage() : "");
                StackTraceElement[] stack = t.getStackTrace();
                for (StackTraceElement el : stack) {
                    if ("UserMainCode".equals(el.getClassName())) {
                        msg += " (at UserMainCode.java:" + el.getLineNumber() + ")";
                        break;
                    }
                }
                payload = msg;
            } finally {
                capture.flush();
                System.setOut(origOut);
            }

            long elapsedMs = Math.max(1L, (System.nanoTime() - startNs) / 1_000_000L);
            String stdoutStr = baos.toString(StandardCharsets.UTF_8);
            origOut.println(
                "__METTL_CASE__|" + c + "|" + (ok ? "1" : "0") + "|"
                + b64.encodeToString(payload.getBytes(StandardCharsets.UTF_8)) + "|"
                + b64.encodeToString(stdoutStr.getBytes(StandardCharsets.UTF_8)) + "|"
                + elapsedMs
            );
        }
    }
}
`;
}

function encodeStdinForCases(cases: Pick<TestCaseSpec, 'times' | 'n' | 'k'>[]): string {
  const lines: string[] = [String(cases.length)];
  for (const tc of cases) {
    lines.push(String(tc.times.length));
    for (const edge of tc.times) {
      lines.push(`${edge[0]} ${edge[1]} ${edge[2]}`);
    }
    lines.push(`${tc.n} ${tc.k}`);
  }
  return lines.join('\n') + '\n';
}

function runCommandWithStdin(
  cmd: string,
  args: string[],
  cwd: string,
  stdinText: string,
  timeoutMs: number
): Promise<{ stdout: string; stderr: string; exitCode: number | null; timedOut: boolean }> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd });
    let stdout = '';
    let stderr = '';
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, timeoutMs);

    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString('utf8');
    });
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString('utf8');
    });
    child.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ stdout, stderr, exitCode: code, timedOut });
    });

    if (stdinText) {
      child.stdin.write(stdinText);
    }
    child.stdin.end();
  });
}

async function compileJavaFile(filePath: string, cwd: string): Promise<string | null> {
  try {
    await execFileAsync('javac', ['-encoding', 'UTF-8', path.basename(filePath)], {
      cwd,
      timeout: 10000,
    });
    return null;
  } catch (err) {
    const execErr = err as { stderr?: string; stdout?: string; message?: string };
    return (execErr.stderr || execErr.stdout || execErr.message || 'Compilation failed').trim();
  }
}

async function executeJava(body: RunJavaRequest): Promise<RunJavaResponse> {
  const code = body.code ?? '';
  const mode = body.mode ?? 'compile_test';
  if (!code.trim()) {
    return {
      status: 'error',
      compileOutput: 'Code editor is empty.',
      executionTimeMs: 0,
      results: [],
      passedCount: 0,
      totalCount: 0,
    };
  }

  const startTime = Date.now();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mettl-java17-'));

  try {
    let javaVersion = 'Java 17';
    try {
      const ver = await execFileAsync('javac', ['-version'], { timeout: 3000 });
      javaVersion = (ver.stdout || ver.stderr || 'Java 17').trim();
    } catch {
      // Keep default label
    }

    const hasMainMethod = /\bpublic\s+static\s+void\s+main\s*\(/.test(code);

    if (hasMainMethod) {
      const classMatch = code.match(/\b(?:public\s+)?class\s+([A-Za-z_]\w*)/);
      const className = classMatch ? classMatch[1] : 'Main';
      const userFile = path.join(tmpDir, `${className}.java`);
      fs.writeFileSync(userFile, code, 'utf8');

      const compileErr = await compileJavaFile(userFile, tmpDir);
      if (compileErr) {
        return {
          status: 'compile_error',
          compileOutput: compileErr,
          javaVersion,
          executionTimeMs: Date.now() - startTime,
          results: [],
          passedCount: 0,
          totalCount: 0,
        };
      }

      const runRes = await runCommandWithStdin(
        'java',
        ['-Xmx256m', className],
        tmpDir,
        body.customInput ?? '',
        5000
      );

      if (runRes.timedOut) {
        return {
          status: 'runtime_error',
          javaVersion,
          executionTimeMs: Date.now() - startTime,
          results: [
            {
              name: 'Execution',
              passed: false,
              input: body.customInput || '(empty)',
              actualOutput: '',
              stdout: runRes.stdout.trim(),
              error: 'Time Limit Exceeded (5000ms)',
              durationMs: 5000,
            },
          ],
          passedCount: 0,
          totalCount: 1,
        };
      }

      const ok = runRes.exitCode === 0;
      return {
        status: ok ? 'success' : 'runtime_error',
        javaVersion,
        executionTimeMs: Date.now() - startTime,
        results: [
          {
            name: 'Main Execution',
            passed: ok,
            input: body.customInput || '(stdin)',
            actualOutput: runRes.stdout.trim() || '(no output)',
            stdout: runRes.stdout.trim(),
            error: ok ? undefined : runRes.stderr.trim() || `Exited with code ${runRes.exitCode}`,
            durationMs: Date.now() - startTime,
          },
        ],
        passedCount: ok ? 1 : 0,
        totalCount: 1,
      };
    }

    // Standard Mercer Mettl UserMainCode flow
    let casesToRun: TestCaseSpec[];
    if (mode === 'custom') {
      const parsed = parseCustomNetworkInput(body.customInput ?? '');
      casesToRun = [
        {
          name: 'Custom Input',
          ...parsed,
          expected: Number.NaN,
        },
      ];
    } else if (mode === 'submit') {
      casesToRun = ALL_CASES;
    } else {
      casesToRun = SAMPLE_CASES;
    }

    const userFile = path.join(tmpDir, 'UserMainCode.java');
    fs.writeFileSync(userFile, code, 'utf8');

    const userCompileErr = await compileJavaFile(userFile, tmpDir);
    if (userCompileErr) {
      return {
        status: 'compile_error',
        compileOutput: userCompileErr,
        javaVersion,
        executionTimeMs: Date.now() - startTime,
        results: [],
        passedCount: 0,
        totalCount: 0,
      };
    }

    const driverFile = path.join(tmpDir, 'MettlDriver.java');
    fs.writeFileSync(driverFile, buildDriverSource(), 'utf8');

    const driverCompileErr = await compileJavaFile(driverFile, tmpDir);
    if (driverCompileErr) {
      return {
        status: 'compile_error',
        compileOutput: driverCompileErr,
        javaVersion,
        executionTimeMs: Date.now() - startTime,
        results: [],
        passedCount: 0,
        totalCount: 0,
      };
    }

    const stdinPayload = encodeStdinForCases(casesToRun);
    const runRes = await runCommandWithStdin('java', ['-Xmx256m', 'MettlDriver'], tmpDir, stdinPayload, 5000);

    if (runRes.timedOut) {
      return {
        status: 'runtime_error',
        javaVersion,
        executionTimeMs: Date.now() - startTime,
        results: [
          {
            name: casesToRun[0]?.name || 'Execution',
            passed: false,
            input: casesToRun[0] ? formatCaseInput(casesToRun[0]) : '',
            actualOutput: '',
            stdout: '',
            error: 'Time Limit Exceeded (5000ms)',
            durationMs: 5000,
          },
        ],
        passedCount: 0,
        totalCount: casesToRun.length,
      };
    }

    const parsedResults: TestCaseResult[] = [];
    const lines = runRes.stdout.split(/\r?\n/);

    for (const line of lines) {
      if (!line.startsWith('__METTL_CASE__|')) continue;
      const parts = line.split('|');
      if (parts.length < 6) continue;
      const idx = Number(parts[1]);
      const ok = parts[2] === '1';
      const payload = Buffer.from(parts[3], 'base64').toString('utf8');
      const stdout = Buffer.from(parts[4], 'base64').toString('utf8').trim();
      const durationMs = Number(parts[5]) || 1;
      const spec = casesToRun[idx];
      if (!spec) continue;

      const isCustom = mode === 'custom';
      const passed = ok && (isCustom || Number(payload) === spec.expected);

      parsedResults.push({
        name: spec.name,
        passed,
        input: spec.isHidden ? 'Hidden Test Case' : formatCaseInput(spec),
        expectedOutput: isCustom ? undefined : spec.isHidden ? 'Hidden' : String(spec.expected),
        actualOutput: ok ? (spec.isHidden && passed ? 'Hidden (Matched)' : payload) : 'Runtime Error',
        stdout,
        error: ok ? undefined : payload,
        durationMs,
        isHidden: spec.isHidden,
      });
    }

    if (parsedResults.length === 0) {
      return {
        status: 'runtime_error',
        javaVersion,
        executionTimeMs: Date.now() - startTime,
        results: [
          {
            name: 'Execution Error',
            passed: false,
            input: '',
            actualOutput: '',
            stdout: runRes.stdout.trim(),
            error: runRes.stderr.trim() || `Java process exited with code ${runRes.exitCode}`,
            durationMs: Date.now() - startTime,
          },
        ],
        passedCount: 0,
        totalCount: casesToRun.length,
      };
    }

    const passedCount = parsedResults.filter((r) => r.passed).length;
    return {
      status: passedCount === parsedResults.length ? 'success' : 'runtime_error',
      javaVersion,
      executionTimeMs: Date.now() - startTime,
      results: parsedResults,
      passedCount,
      totalCount: parsedResults.length,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to execute Java code';
    return {
      status: 'error',
      compileOutput: message,
      executionTimeMs: Date.now() - startTime,
      results: [],
      passedCount: 0,
      totalCount: 0,
    };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function readJsonBody(req: IncomingMessage): Promise<RunJavaRequest> {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk: Buffer) => {
      raw += chunk.toString('utf8');
      if (raw.length > 200_000) {
        reject(new Error('Request payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? (JSON.parse(raw) as RunJavaRequest) : {});
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function attachMiddleware(middlewares: {
  use: (path: string, handler: (req: IncomingMessage, res: ServerResponse) => void) => void;
}) {
  middlewares.use('/api/run-java', async (req, res) => {
    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ status: 'error', compileOutput: 'Method not allowed' }));
      return;
    }

    try {
      const body = await readJsonBody(req);
      const result = await executeJava(body);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(result));
    } catch (err) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          status: 'error',
          compileOutput: err instanceof Error ? err.message : 'Bad request',
          executionTimeMs: 0,
          results: [],
          passedCount: 0,
          totalCount: 0,
        })
      );
    }
  });
}

export function javaRunnerPlugin(): Plugin {
  return {
    name: 'mettl-java17-runner',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}
