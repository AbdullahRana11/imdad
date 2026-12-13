package pk.edu.imdad.api;

import java.nio.file.Path;

/**
 * Headless multi-worker contention benchmark writing JSON and Markdown summaries.
 */
public final class StressRunner {
    private StressRunner() {
    }

    /**
     * Runs the contention benchmark for the specified worker count and seed, writing JSON and Markdown reports.
     *
     * @param workers worker thread count
     * @param seed PRNG seed
     * @param repetitions number of repetitions per worker configuration
     * @param outJson output JSON report path (nullable)
     * @param outMd output Markdown report path (nullable)
     */
    public static void runAndWrite(int workers, long seed, int repetitions, Path outJson, Path outMd) {
        throw new UnsupportedOperationException("StressRunner.runAndWrite not implemented yet");
    }
}
