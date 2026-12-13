package pk.edu.imdad.idrl;

import pk.edu.imdad.model.CompiledPolicy;
import pk.edu.imdad.model.Decision;
import pk.edu.imdad.model.Facts;
import pk.edu.imdad.model.ports.Evaluator;

/**
 * Pure stateless IDRL policy evaluator executing compiled ASTs over normalized facts.
 */
public final class IdrlEvaluator implements Evaluator {
    /**
     * Creates a stateless IDRL evaluator instance.
     */
    public IdrlEvaluator() {
    }

    /**
     * Evaluates all matching rules in descending priority then source order.
     *
     * @param policy compiled policy
     * @param facts normalized facts
     * @param revision positive facts revision
     * @return evaluated decision
     */
    @Override
    public Decision decide(CompiledPolicy policy, Facts facts, long revision) {
        throw new UnsupportedOperationException("IdrlEvaluator.decide not implemented yet");
    }
}
