import production from "../apps/engine/origins.json";

export function endpoints(dev: boolean) {
  return dev
    ? {
        web: "http://localhost:3001",
        arena: "http://localhost:3000",
        engine: "http://localhost:8000",
      }
    : production;
}
