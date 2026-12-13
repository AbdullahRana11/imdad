package pk.edu.imdad.idrl;

import pk.edu.imdad.model.Compilation;
import pk.edu.imdad.model.ports.PolicyCompiler;

/**
 * ANTLR4-backed IDRL policy compiler enforcing size, nesting, lexical, syntactic, and semantic rules.
 */
public final class IdrlCompiler implements PolicyCompiler {
    /**
     * Creates a stateless IDRL compiler instance.
     */
    public IdrlCompiler() {
    }

    /**
     * Compiles raw UTF-8 policy text into an immutable compiled policy or bounded diagnostics.
     *
     * @param source UTF-8 IDRL policy text
     * @return compilation outcome
     */
    @Override
    public Compilation compile(String source) {
        throw new UnsupportedOperationException("IdrlCompiler.compile not implemented yet");
    }
}
