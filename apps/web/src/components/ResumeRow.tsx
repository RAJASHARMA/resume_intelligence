import type { ResumeRecord } from '../services/resumeApi';

const formatSize = (size: number) => {
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

type ResumeRowProps = {
  resume: ResumeRecord;
};

export default function ResumeRow({ resume }: ResumeRowProps) {
  return (
    <tr>
      <td>
        <span className="resume-file-name">{resume.originalFileName}</span>
        <small>{formatSize(resume.fileSize)}</small>
      </td>
      <td>{resume.candidateName || '—'}</td>
      <td>{resume.email || '—'}</td>
      <td>{resume.phone || '—'}</td>
      <td>{resume.location || '—'}</td>
      <td>
        {resume.totalExperience == null
          ? '—'
          : `${resume.totalExperience} years`}
      </td>
      <td>
        <span className={`status-pill ${resume.status.toLowerCase()}`}>
          {resume.status.toLowerCase()}
        </span>
      </td>
      <td>{new Date(resume.createdAt).toLocaleDateString()}</td>
    </tr>
  );
}
