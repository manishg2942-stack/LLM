import api from "./api";

const interviewService = {
  async startInterview(payload) {
    const { data } = await api.post("/interview/start", payload);
    return data;
  },
  async answerInterview(payload) {
    const { data } = await api.post("/interview/answer", payload);
    return data;
  },
  async getInterviewResult(interviewId) {
    const { data } = await api.get(`/interview/result/${interviewId}`);
    return data;
  },
  async getHistory() {
    const { data } = await api.get("/interview/history");
    return data;
  }
};

export default interviewService;
