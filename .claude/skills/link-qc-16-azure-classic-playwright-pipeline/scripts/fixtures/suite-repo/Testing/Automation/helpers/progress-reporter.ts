// Fixture: the incremental reporter (does nothing without PW_PROGRESS_FILE).
export default class ProgressReporter {
  file = process.env.PW_PROGRESS_FILE;
}
