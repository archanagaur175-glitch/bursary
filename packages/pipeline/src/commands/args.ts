/**
 * Shared CLI argument helpers.
 *
 * pnpm runs a filtered script from the package directory; `INIT_CWD` keeps a
 * path typed at the repository root meaningful.
 */
export interface FileArgs {
  file: string | null;
  json: boolean;
}

export function baseDir(): string {
  return process.env.INIT_CWD ?? process.cwd();
}

export function parseFileArgs(argv: readonly string[]): FileArgs {
  const args: FileArgs = { file: null, json: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === undefined) continue;
    if (arg === "--json") {
      args.json = true;
    } else if (arg === "--file") {
      args.file = argv[index + 1] ?? null;
      index += 1;
    } else if (arg.startsWith("--file=")) {
      args.file = arg.slice("--file=".length);
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }
  return args;
}
