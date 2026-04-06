import api from "./api";

const compilerService = {
  async getLanguages() {
    const { data } = await api.get("/compiler/languages");
    return data.languages;
  },
  async execute(payload) {
    const { data } = await api.post("/compiler/execute", payload);
    return data;
  }
};

export default compilerService;
