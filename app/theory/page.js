import Link from "next/link";
import { buildModel } from "../../lib/ballistics";
import { Equation } from "../../components/equation";

const baseline = buildModel(2.26, 15, 10);
const InlineMath = ({ math }) => <Equation math={math} block={false} />;

export const metadata = {
  title: "Optimal Zero Theory"
};

export default function TheoryPage() {
  return (
    <div className="site-shell">
      <header className="topbar">
        <Link className="brand" href="/">
          <span className="brand-mark">OZ</span>
          <span className="brand-copy">
            <span className="brand-title">Optimal Zero</span>
            <span className="brand-subtitle">Help you find the best zero from a statistics view.</span>
          </span>
        </Link>
        <nav className="nav">
          <Link href="/dashboard">Dashboard</Link>
          <Link className="active" href="/theory">
            Theory
          </Link>
        </nav>
      </header>

      <main className="theory-layout">
        <section className="theory-intro">
          <h1>Optimal Zero Distance Selection under Stochastic Engagement Range</h1>
          <p className="theory-lead">
            This page keeps the model simple: define the engagement distance as
            a random variable, define bullet offset as a function of distance
            and zero, then optimize the zero against a chosen error metric.
          </p>
        </section>

        <article className="theory-article">
          <section>
            <h2>1. Background</h2>
            <p>
              When a rifle is zeroed at distance <InlineMath math="z" />, the
              bullet&apos;s line of flight intersects the line of sight at that
              range. At any other target distance <InlineMath math="d" />, the
              impact offset is a deterministic function{" "}
              <InlineMath math="f(d; z)" /> measured in inches relative to the
              point of aim.
            </p>
            <p>
              The practical issue is that engagement distance is not known in
              advance. We therefore model distance as a random variable{" "}
              <InlineMath math="D" />, and treat zero distance as a decision
              variable chosen under uncertainty.
            </p>
          </section>

          <section>
            <h2>2. Notation</h2>
            <table className="info-table">
              <thead>
                <tr>
                  <th>Symbol</th>
                  <th>Definition</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><InlineMath math="z" /></td>
                  <td>Zero distance in yards</td>
                </tr>
                <tr>
                  <td><InlineMath math="D" /></td>
                  <td>Random engagement distance</td>
                </tr>
                <tr>
                  <td><InlineMath math="f(d; z)" /></td>
                  <td>
                    Ballistic offset at target distance <InlineMath math="d" />
                  </td>
                </tr>
                <tr>
                  <td><InlineMath math="p(d)" /></td>
                  <td>Truncated and renormalized range density</td>
                </tr>
                <tr>
                  <td><InlineMath math="\mu, \sigma" /></td>
                  <td>Mean and standard deviation of the engagement model</td>
                </tr>
              </tbody>
            </table>
          </section>

          <section>
            <h2>3. Engagement Model</h2>
            <p>The engagement distance follows a Gamma distribution:</p>
            <Equation math={"D \\sim \\text{Gamma}(\\alpha,\\beta), \\qquad \\alpha = \\frac{\\mu^2}{\\sigma^2}, \\quad \\beta = \\frac{\\sigma^2}{\\mu}"} />
            <p>
              Gamma works here because support is positive, the shape can be
              right-skewed, and the first two moments map directly to operational
              assumptions.
            </p>
          </section>

          <section>
            <h2>4. Ballistic Response</h2>
            <p>
              For each candidate zero distance, the model computes a trajectory
              table and linearly interpolates offset at half-yard resolution.
            </p>
            <Equation math={"f(d;z) = \\text{interp}\\left(\\text{trajectory}(z), d\\right)"} />
            <p>
              That offset function is then weighted by the engagement density.
            </p>
          </section>

          <section>
            <h2>5. Objectives</h2>
            <h3>Weighted Mean Offset</h3>
            <Equation math={"\\mathbb{E}_D[f(D;z)] = \\int_0^{150} f(d;z) p(d)\\,dd"} />
            <p>
              This shows signed bias, but positive and negative misses can cancel
              each other out.
            </p>

            <h3>Weighted Variance</h3>
            <Equation math={"\\mathrm{Var}_D[f(D;z)] = \\int_0^{150} \\left(f(d;z)-\\mathbb{E}_D[f(D;z)]\\right)^2 p(d)\\,dd"} />
            <p>
              This measures consistency across likely engagement ranges.
            </p>

            <h3>Weighted Mean Absolute Offset</h3>
            <Equation math={"\\mathbb{E}_D[|f(D;z)|] = \\int_0^{150} |f(d;z)|\\,p(d)\\,dd"} />
            <p>
              This is usually the most operational metric when no hold
              correction is applied, because misses do not cancel by sign.
            </p>
          </section>

          <section>
            <h2>6. Optimization</h2>
            <Equation
              className="formula-block compact"
              math={"z^*_{\\mathrm{var}} = \\arg\\min_{z \\in \\{1,\\dots,100\\}} \\mathrm{Var}_D[f(D;z)]"}
            />
            <Equation
              className="formula-block compact"
              math={"z^*_{\\mathrm{abs}} = \\arg\\min_{z \\in \\{1,\\dots,100\\}} \\mathbb{E}_D[|f(D;z)|]"}
            />
            <p>
              These criteria emphasize different behavior: consistency versus
              average miss distance.
            </p>
          </section>

          <section>
            <h2>7. Numerical Method</h2>
            <p>
              The app evaluates a dense grid on <InlineMath math="[0,150]" />,
              interpolates offset values between whole-yard samples, normalizes
              the Gamma weights, and scores every zero from 1 to 100 yards.
            </p>
            <p>
              The dashboard exposes riser height, Gamma mean, and Gamma standard deviation
              as the primary inputs. The recommendation and charts update from
              those parameters in real time.
            </p>
          </section>

          <section>
            <h2>8. Baseline Result</h2>
            <p className="baseline-copy">
              Baseline parameters: <InlineMath math="\mu = 15" /> yd, standard deviation{" "}
              <InlineMath math="= 10" /> yd, riser{" "}
              <InlineMath math="= 2.26" /> in.
            </p>
            <table className="info-table">
              <thead>
                <tr>
                  <th>Criterion</th>
                  <th>Optimal Zero</th>
                  <th>Variance (in²)</th>
                  <th>Std Dev (in)</th>
                  <th>Mean Offset (in)</th>
                  <th>Mean |Offset| (in)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Min Variance</td>
                  <td>
                    <strong>{baseline.bestByVariance.zero} yd</strong>
                  </td>
                  <td>{baseline.bestByVariance.weightedVariance.toFixed(3)}</td>
                  <td>{baseline.bestByVariance.standardDeviation.toFixed(3)}</td>
                  <td>{baseline.bestByVariance.meanOffset.toFixed(3)}</td>
                  <td>{baseline.bestByVariance.meanAbsOffset.toFixed(3)}</td>
                </tr>
                <tr>
                  <td>Min Mean |Offset|</td>
                  <td>
                    <strong>{baseline.bestByAbs.zero} yd</strong>
                  </td>
                  <td>{baseline.bestByAbs.weightedVariance.toFixed(3)}</td>
                  <td>{baseline.bestByAbs.standardDeviation.toFixed(3)}</td>
                  <td>{baseline.bestByAbs.meanOffset.toFixed(3)}</td>
                  <td>{baseline.bestByAbs.meanAbsOffset.toFixed(3)}</td>
                </tr>
              </tbody>
            </table>
          </section>
        </article>
      </main>
    </div>
  );
}
