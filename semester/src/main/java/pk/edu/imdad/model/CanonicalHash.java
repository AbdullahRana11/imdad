package pk.edu.imdad.model;

/**
 * Canonical SHA-256 hashing utilities for policies, payloads, and replay digests.
 */
public final class CanonicalHash {
    private CanonicalHash() {
    }

    /**
     * Computes lowercase SHA-256 hex digest of a UTF-8 string.
     *
     * @param utf8Text input text
     * @return 64-char lowercase hex digest
     */
    public static String sha256Hex(String utf8Text) {
        throw new UnsupportedOperationException("CanonicalHash.sha256Hex not implemented yet");
    }

    /**
     * Normalizes CRLF and CR line endings to LF and computes SHA-256 hex digest.
     *
     * @param text raw text
     * @return 64-char lowercase hex digest of LF-normalized UTF-8 bytes
     */
    public static String sha256NormalizedLf(String text) {
        throw new UnsupportedOperationException("CanonicalHash.sha256NormalizedLf not implemented yet");
    }
}
