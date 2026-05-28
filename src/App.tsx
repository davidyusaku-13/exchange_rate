import { Converter } from "./Converter";
import "./index.css";

export function App() {
  return (
    <div className="container mx-auto p-4 relative z-10">
      <div className="flex justify-center items-center min-h-[calc(100vh-2rem)]">
        <Converter />
      </div>
    </div>
  );
}

export default App;
