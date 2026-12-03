// Fixture: a helper that is inert without its runner variable.
export function heartbeatFile(): string | undefined {
  return process.env.PW_PROGRESS_FILE;
}
