import { useState } from "react";
import resumeService from "../services/resumeService";
import { useAuth } from "../hooks/useAuth";

function ResumeUploader() {
  const [status, setStatus] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const { updateUser, user } = useAuth();

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    try {
      setIsUploading(true);
      setStatus("Uploading and parsing your resume...");
      const data = await resumeService.uploadResume(file);
      updateUser({ ...user, parsedResume: data.parsedResume });
      setStatus("Resume uploaded successfully.");
    } catch (error) {
      setStatus(error.response?.data?.message || "Failed to upload resume.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <section className="glass-panel p-6 shadow-glow">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-orange-200">Resume</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">Upload and tailor your interview</h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">
            Upload a PDF or DOCX resume to generate role-specific interview questions and sharper follow-ups.
          </p>
        </div>
        <label className="inline-flex cursor-pointer items-center justify-center rounded-full bg-orange-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-400">
          <input
            type="file"
            className="hidden"
            accept=".pdf,.doc,.docx"
            onChange={handleUpload}
            disabled={isUploading}
          />
          {isUploading ? "Uploading..." : "Upload Resume"}
        </label>
      </div>

      {status ? <p className="mt-4 text-sm text-orange-100">{status}</p> : null}

      {user?.parsedResume?.resumeText ? (
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
            <h3 className="text-sm font-semibold text-white">Skills</h3>
            <p className="mt-2 text-sm text-slate-300">
              {(user.parsedResume.skills || []).join(", ") || "No skills extracted yet"}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
            <h3 className="text-sm font-semibold text-white">Projects</h3>
            <p className="mt-2 text-sm text-slate-300">
              {(user.parsedResume.projects || []).slice(0, 3).join(" | ") || "No projects extracted yet"}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
            <h3 className="text-sm font-semibold text-white">Experience</h3>
            <p className="mt-2 text-sm text-slate-300">
              {(user.parsedResume.experience || []).slice(0, 3).join(" | ") ||
                "No experience extracted yet"}
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}

export default ResumeUploader;
