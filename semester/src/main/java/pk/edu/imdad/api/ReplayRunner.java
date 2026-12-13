package pk.edu.imdad.api;

import java.nio.file.Path;

/**
 * Headless deterministic journal replay verifier comparing canonical cycle digests.
 */
public final class ReplayRunner {
    /**
     * Result of replaying a journal file.
     *
     * @param matched true if every cycle digest matched the recorded journal
     * @param cyclesVerified total committed cycles verified
     * @param finalDigest SHA-256 hex digest of final replayed state
     * @param mismatchCycle sequence number of first mismatching cycle, or -1 if matched
     * @param firstDiffPath first differing canonical JSON path on mismatch, else null
     * @param message summary message
     */
    public record ReplayResult(
            boolean matched,
            int cyclesVerified,
            String finalDigest,
            long mismatchCycle,
            String firstDiffPath,
            String message
    ) {
    }

    private ReplayRunner() {
    }

    /**
     * Replays a JSONL journal file from clean initial state and verifies cycle-by-cycle digests.
     *
     * @param journalPath path to JSONL journal
     * @return verification result
     */
    public static ReplayResult replayFile(Path journalPath) {
        throw new UnsupportedOperationException("ReplayRunner.replayFile not implemented yet");
    }
}
