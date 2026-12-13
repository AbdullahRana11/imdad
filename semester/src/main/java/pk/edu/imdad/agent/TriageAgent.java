package pk.edu.imdad.agent;

import java.util.List;
import java.util.Objects;
import pk.edu.imdad.model.CompiledPolicy;
import pk.edu.imdad.model.Decision;
import pk.edu.imdad.model.Facts;
import pk.edu.imdad.model.ports.Evaluator;

/**
 * Agent role responsible for stateless IDRL policy AST evaluation over case facts.
 */
public final class TriageAgent {
    private final Evaluator evaluator;

    /**
     * Constructs a triage agent backed by the given {@link Evaluator}.
     *
     * @param evaluator stateless policy evaluator
     */
    public TriageAgent(Evaluator evaluator) {
        this.evaluator = Objects.requireNonNull(evaluator, "evaluator");
    }

    /**
     * Evaluates the active policy over {@code facts} at {@code revision}.
     *
     * @param policy active compiled policy
     * @param facts normalized facts
     * @param revision case facts revision
     * @return immutable triage decision
     */
    public Decision evaluate(CompiledPolicy policy, Facts facts, long revision) {
        return evaluator.decide(policy, facts, revision);
    }

    /**
     * Extracts names of matched rules from {@code decision} that declare at least one resource.
     *
     * @param decision evaluated decision
     * @param policy active policy
     * @return highest matching resource-producing rule priority, or 0 if none
     */
    public int highestResourcePriority(Decision decision, CompiledPolicy policy) {
        throw new UnsupportedOperationException("TriageAgent.highestResourcePriority not implemented yet");
    }
}
