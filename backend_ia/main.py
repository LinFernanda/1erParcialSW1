from fastapi import FastAPI

app = FastAPI(
    title="Microservicio IA",
    description="Microservicio de Inteligencia Artificial",
    version="1.0.0",
)


@app.get("/")
def root():
    return {"status": "activo", "mensaje": "El microservicio de IA está activo 🚀"}
