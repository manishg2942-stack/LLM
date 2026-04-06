import api from "./api";

const resumeService = {
  async uploadResume(file) {
    const formData = new FormData();
    formData.append("resume", file);
    const { data } = await api.post("/resume/upload", formData, {
      headers: {
        "Content-Type": "multipart/form-data"
      }
    });
    return data;
  }
};

export default resumeService;
