import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import ResumeRow from './ResumeRow';

import {
  listResumes,
  uploadResume,
  type ResumeRecord,
} from '../services/resumeApi';

export default function Resumes() {
  const [resumes, setResumes] = useState<ResumeRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [message, setMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const refreshResumes = useCallback(async () => {
    setIsLoading(true);
    try {
      setResumes(await listResumes());
      setMessage(null);
    } catch (error) {
      setMessage({
        type: 'error',
        text:
          error instanceof Error ? error.message : 'Could not load resumes.',
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshResumes();
  }, [refreshResumes]);

  const handleUpload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    const form = event.currentTarget;
    const file = new FormData(form).get('resume');
    if (!(file instanceof File) || file.size === 0) {
      setMessage({ type: 'error', text: 'Choose a resume file to upload.' });
      return;
    }

    setIsUploading(true);
    try {
      await uploadResume(file);
      form.reset();
      setMessage({ type: 'success', text: 'Resume uploaded successfully.' });
      setResumes(await listResumes());
    } catch (error) {
      setMessage({
        type: 'error',
        text:
          error instanceof Error
            ? error.message
            : 'Could not upload the resume.',
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <main className="resumes-page">
      <header className="resumes-header">
        <div>
          <Link className="back-link" to="/">
            ← Home
          </Link>
          <p className="eyebrow">Resume Intelligence</p>
          <h1>Resumes</h1>
        </div>
      </header>

      <section className="upload-panel" aria-labelledby="upload-title">
        <div>
          <h2 id="upload-title">Upload a resume</h2>
          <p>PDF or DOCX files up to 10 MB.</p>
        </div>
        <form className="upload-form" onSubmit={handleUpload}>
          <input
            accept=".pdf,.docx"
            aria-label="Choose resume file"
            name="resume"
            required
            type="file"
          />
          <button disabled={isUploading} type="submit">
            {isUploading ? 'Uploading…' : 'Upload resume'}
          </button>
        </form>
      </section>

      {message && (
        <p className={`feedback ${message.type}`} role="status">
          {message.text}
        </p>
      )}

      <section
        className="resume-table-panel"
        aria-labelledby="resume-list-title"
      >
        <div className="table-heading">
          <h2 id="resume-list-title">Uploaded resumes</h2>
          {!isLoading && <span>{resumes.length} files</span>}
        </div>
        <div className="table-scroll">
          <table className="resume-table">
            <thead>
              <tr>
                <th>File</th>
                <th>Candidate</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Location</th>
                <th>Experience</th>
                <th>Status</th>
                <th>Uploaded</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td className="table-empty" colSpan={8}>
                    Loading resumes…
                  </td>
                </tr>
              ) : resumes.length === 0 ? (
                <tr>
                  <td className="table-empty" colSpan={8}>
                    No resumes uploaded yet.
                  </td>
                </tr>
              ) : (
                resumes.map((resume) => (
                  <ResumeRow key={resume.id} resume={resume} />
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
