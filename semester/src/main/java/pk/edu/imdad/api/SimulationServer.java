package pk.edu.imdad.api;

import java.io.IOException;
import pk.edu.imdad.agent.SimulationCoordinator;
import pk.edu.imdad.model.CompiledPolicy;
import pk.edu.imdad.model.ports.PolicyCompiler;

/**
 * Embedded JDK {@code HttpServer} exposing static simulation UI assets and {@code /sim/v1/*} JSON routes
 * bound strictly to loopback {@code 127.0.0.1}.
 */
public final class SimulationServer implements AutoCloseable {
    /**
     * Constructs and binds the simulation HTTP server without starting it yet.
     *
     * @param port port to bind (0 for ephemeral)
     * @param coordinator simulation coordinator
     * @param compiler IDRL compiler
     * @param defaultPolicy bundled default policy for resets
     * @throws IOException if socket binding fails
     */
    public SimulationServer(int port, SimulationCoordinator coordinator, PolicyCompiler compiler, CompiledPolicy defaultPolicy)
            throws IOException {
        throw new UnsupportedOperationException("SimulationServer not implemented yet");
    }

    /**
     * Starts serving HTTP requests.
     */
    public void start() {
        throw new UnsupportedOperationException("SimulationServer.start not implemented yet");
    }

    /**
     * Returns the bound local TCP port.
     * @return bound port
     */
    public int port() {
        throw new UnsupportedOperationException("SimulationServer.port not implemented yet");
    }

    /**
     * Stops the HTTP server cleanly.
     */
    @Override
    public void close() {
        throw new UnsupportedOperationException("SimulationServer.close not implemented yet");
    }
}
