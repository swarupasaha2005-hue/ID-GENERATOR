import "./App.css";
import { BuilderIdCardFlow } from "./components/BuilderIdCardFlow";

export default function App() {
  return (
    <div className="app">
      <header className="app__header">
        <h1>Hacker House Goa — Builder ID Card</h1>
      </header>

      <main className="app__main">
        <BuilderIdCardFlow />
      </main>
    </div>
  );
}
