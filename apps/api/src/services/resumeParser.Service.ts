import * as chrono from 'chrono-node';
import nlp from 'compromise';

export type ParsedSkill = {
  name: string;
  normalizedName: string;
};

export type ParsedEducation = {
  institution: string | null;
  degree: string | null;
  fieldOfStudy: string | null;
  startYear: number | null;
  endYear: number | null;
};

export type ParsedExperience = {
  company: string | null;
  jobTitle: string | null;
  description: string | null;
  startDate: Date | null;
  endDate: Date | null;
  isCurrent: boolean;
};

export type ParsedResume = {
  candidateName: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  totalExperience: number | null;
  skills: ParsedSkill[];
  education: ParsedEducation[];
  experiences: ParsedExperience[];
};

const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_PATTERN = /\+?\d[\d\s().-]{8,}\d/;
const YEAR_PATTERN = /\b(?:19|20)\d{2}\b/g;
const CURRENT_PATTERN = /\b(?:present|current|ongoing|now)\b/i;

const SECTION_HEADINGS = new Set([
  'summary',
  'profile',
  'objective',
  'skills',
  'technical skills',
  'experience',
  'work experience',
  'professional experience',
  'employment',
  'education',
  'academic background',
  'projects',
  'certifications',
  'certificates',
  'achievements',
  'languages',
]);

const SKILL_CATALOG: Record<string, string> = {
  //TODO:  have to use from jobSkill table
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  node: 'Node.js',
  'node.js': 'Node.js',
  react: 'React',
  'react.js': 'React',
  reactjs: 'React',
  redux: 'Redux',
  angular: 'Angular',
  vue: 'Vue.js',
  'vue.js': 'Vue.js',
  python: 'Python',
  java: 'Java',
  csharp: 'C#',
  'c#': 'C#',
  cpp: 'C++',
  'c++': 'C++',
  sql: 'SQL',
  postgresql: 'PostgreSQL',
  mysql: 'MySQL',
  ruby: 'Ruby',
  rails: 'Ruby on Rails',
  'ruby on rails': 'Ruby on Rails',
  rspec: 'RSpec',
  sidekiq: 'Sidekiq',
  jquery: 'jQuery',
  jasmine: 'Jasmine',
  jira: 'Jira',
  heroku: 'Heroku',
  docker: 'Docker',
  kubernetes: 'Kubernetes',
  aws: 'AWS',
  azure: 'Azure',
  gcp: 'Google Cloud',
  'google cloud': 'Google Cloud',
  git: 'Git',
  'github actions': 'GitHub Actions',
  graphql: 'GraphQL',
  rest: 'REST API',
  'rest api': 'REST API',
  microservices: 'Microservices',
  prisma: 'Prisma',
  express: 'Express.js',
  'express.js': 'Express.js',
  nestjs: 'NestJS',
  spring: 'Spring',
  django: 'Django',
  flask: 'Flask',
  dotnet: '.NET',
  '.net': '.NET',
  html: 'HTML',
  css: 'CSS',
  sass: 'SASS',
  jest: 'Jest',
  playwright: 'Playwright',
  cypress: 'Cypress',
  linux: 'Linux',
  agile: 'Agile',
  scrum: 'Scrum',
};

const cleanLines = (rawText: string): string[] =>
  rawText
    .replace(/\r/g, '')
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

const normalizeHeading = (line: string): string =>
  line
    .toLowerCase()
    .replace(/[^a-z ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const matchesHeading = (line: string, heading: string): boolean => {
  const trimmed = line.trim();
  if (!trimmed.toLowerCase().startsWith(heading)) return false;
  const suffix = trimmed.slice(heading.length);
  return suffix === '' || /^[\s:|\-–—]/.test(suffix);
};

const extractSection = (lines: string[], headingNames: string[]): string[] => {
  const findHeading = (line: string) =>
    headingNames.find((heading) => matchesHeading(line, heading));
  const headingIndex = lines.findIndex((line) => Boolean(findHeading(line)));
  if (headingIndex < 0) return [];

  const heading = findHeading(lines[headingIndex] ?? '');
  const inlineContent = heading
    ? (lines[headingIndex] ?? '').replace(
        new RegExp(
          `^\\s*${heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*[:|-]?\\s*`,
          'i',
        ),
        '',
      )
    : '';
  const section = inlineContent ? [inlineContent] : [];

  for (const line of lines.slice(headingIndex + 1)) {
    if (
      [...SECTION_HEADINGS].some((sectionHeading) =>
        matchesHeading(line, sectionHeading),
      )
    ) {
      break;
    }
    section.push(line);
  }

  return section;
};

const extractName = (lines: string[]): string | null => {
  for (const line of lines.slice(0, 12)) {
    if (
      line.length > 70 ||
      EMAIL_PATTERN.test(line) ||
      PHONE_PATTERN.test(line) ||
      SECTION_HEADINGS.has(normalizeHeading(line)) ||
      /https?:|linkedin|github|address|location/i.test(line)
    ) {
      continue;
    }

    const people = nlp(line).people().out('array') as string[];
    const candidate = people.find((person) => person.split(/\s+/).length <= 5);
    if (candidate) return candidate.trim();
  }

  const firstLine = lines.find(
    (line) =>
      line.length <= 50 &&
      /^[A-Za-z][A-Za-z.' -]+$/.test(line) &&
      !SECTION_HEADINGS.has(normalizeHeading(line)),
  );
  return firstLine?.trim() ?? null;
};

const extractPhone = (text: string): string | null => {
  const matches = text.match(new RegExp(PHONE_PATTERN, 'g')) ?? [];
  return matches.find((match) => match.replace(/\D/g, '').length >= 10) ?? null;
};

const extractLocation = (lines: string[]): string | null => {
  const headerLines = lines.slice(0, 15);
  const labelled = headerLines
    .join('\n')
    .match(/(?:location|address)\s*[:|-]\s*([^\n|]+)/i);
  if (labelled?.[1]) return labelled[1].trim();

  for (const line of headerLines) {
    if (
      line.length > 60 ||
      !/^[A-Za-z][A-Za-z .-]+,\s*[A-Za-z .-]+$/.test(line)
    ) {
      continue;
    }
    if (/https?:|email|phone|engineer|developer|experience/i.test(line))
      continue;
    const places = nlp(line).places().out('array') as string[];
    if (places.length > 0) return line.trim();
  }

  for (const segment of headerLines.flatMap((line) =>
    line.split(/\s*[|•]\s*/),
  )) {
    if (
      segment.length > 60 ||
      !/^[A-Za-z][A-Za-z .-]+,\s*[A-Za-z .-]+$/.test(segment) ||
      EMAIL_PATTERN.test(segment) ||
      PHONE_PATTERN.test(segment)
    ) {
      continue;
    }
    const places = nlp(segment).places().out('array') as string[];
    if (places.length > 0) return segment.trim();
  }

  return null;
};

const extractSkills = (rawText: string): ParsedSkill[] => {
  const lowerText = rawText.toLowerCase();
  const skills = Object.entries(SKILL_CATALOG)
    .filter(([alias]) => {
      const escapedAlias = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(
        `(?:^|[^a-z0-9+#.])${escapedAlias}(?:$|[^a-z0-9+#.])`,
        'i',
      ).test(lowerText);
    })
    .map(([, name]) => name);

  return [...new Set(skills)].map((name) => ({
    name,
    normalizedName: name.toLowerCase(),
  }));
};

const extractYears = (line: string): number[] =>
  (line.match(YEAR_PATTERN) ?? []).map(Number);

const extractEducation = (lines: string[]): ParsedEducation[] => {
  const section = extractSection(lines, ['education', 'academic background']);
  const entries: ParsedEducation[] = [];

  for (const line of section) {
    if (!/university|college|institute|school|academy/i.test(line)) continue;

    const lineIndex = section.indexOf(line);
    const nearbyLines = section.slice(
      Math.max(0, lineIndex - 2),
      lineIndex + 2,
    );
    const context = nearbyLines.join(' ');
    const years = extractYears(context);
    const degreeLine = nearbyLines.find((value) =>
      /^(?:bachelors?|masters?|b\.?tech|m\.?tech|b\.?sc|m\.?sc|b\.?com|m\.?com|mba|phd|diploma)\b/i.test(
        value,
      ),
    );
    const degree =
      degreeLine?.split(/\s+(?:from|at)\s+|[,|;]/i)[0]?.trim() ?? null;
    const fieldOfStudy = degreeLine
      ?.match(/\b(?:in|of)\s+(.+?)(?=\s+(?:from|at)\b|[,|;]|$)/i)?.[1]
      ?.trim();
    const institution =
      line
        .match(
          /(?:from|at)\s+(.+?(?:university|college|institute|school|academy))/i,
        )?.[1]
        ?.trim() ??
      line
        .replace(/\b(?:19|20)\d{2}\b/g, '')
        .replace(/\s+(?:-|–|—)\s+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    entries.push({
      institution: institution || null,
      degree,
      fieldOfStudy: fieldOfStudy ?? null,
      startYear: years[0] ?? null,
      endYear: years.at(-1) ?? null,
    });
  }

  return entries.slice(0, 10);
};

const parseExperienceDateRange = (
  line: string,
): Pick<ParsedExperience, 'startDate' | 'endDate' | 'isCurrent'> | null => {
  const dateParts = line.split(/\s+(?:-|–|—|to)\s+/i);
  if (dateParts.length < 2) return null;

  const startPart = dateParts[0] ?? '';
  const endPart = dateParts[1] ?? '';
  const startYear = startPart.match(YEAR_PATTERN)?.[0];
  const endYear = endPart.match(YEAR_PATTERN)?.[0];
  const startDate = startYear
    ? (chrono.parseDate(startPart) ?? new Date(Number(startYear), 0, 1))
    : chrono.parseDate(startPart);
  const isCurrent = CURRENT_PATTERN.test(endPart);
  const endDate = isCurrent
    ? null
    : endYear
      ? (chrono.parseDate(endPart) ?? new Date(Number(endYear), 0, 1))
      : chrono.parseDate(endPart);

  return startDate && (isCurrent || endDate)
    ? { startDate, endDate, isCurrent }
    : null;
};

const extractExperiences = (lines: string[]): ParsedExperience[] => {
  const section = extractSection(lines, [
    'experience',
    'work experience',
    'professional experience',
    'employment',
  ]);
  const experiences: ParsedExperience[] = [];

  for (let index = 0; index < section.length; index += 1) {
    const line = section[index] ?? '';
    const dateRange = parseExperienceDateRange(line);
    if (!dateRange) continue;

    const context = section.slice(Math.max(0, index - 2), index).reverse();
    const inlineJobTitle = line.match(
      /^(.*?)\s*\(?\s*(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+)?(?:19|20)\d{2}\s*(?:-|–|—|to)\s*/i,
    )?.[1];
    const jobTitle =
      inlineJobTitle?.trim() ||
      context.find((value) =>
        /engineer|developer|manager|analyst|consultant|designer|lead|architect|intern|specialist|officer/i.test(
          value,
        ),
      );
    const company = context.find((value) => value !== jobTitle);
    const descriptionLines = section.slice(index + 1, index + 6);
    const nextRangeIndex = descriptionLines.findIndex((value) =>
      Boolean(parseExperienceDateRange(value)),
    );

    experiences.push({
      company: company?.trim() ?? null,
      jobTitle: jobTitle?.trim() ?? null,
      description:
        descriptionLines
          .slice(
            0,
            nextRangeIndex < 0 ? descriptionLines.length : nextRangeIndex,
          )
          .join('\n') || null,
      ...dateRange,
    });
  }

  return experiences.slice(0, 20);
};

const calculateTotalExperience = (
  experiences: ParsedExperience[],
): number | null => {
  const intervals = experiences
    .filter((experience) => experience.startDate)
    .map((experience) => ({
      start: experience.startDate!.getTime(),
      end: (experience.endDate ?? new Date()).getTime(),
    }))
    .sort((left, right) => left.start - right.start);

  if (intervals.length === 0) return null;

  const merged = intervals.reduce<Array<{ start: number; end: number }>>(
    (result, interval) => {
      const previous = result.at(-1);
      if (!previous || interval.start > previous.end) {
        result.push({ ...interval });
      } else if (interval.end > previous.end) {
        previous.end = interval.end;
      }
      return result;
    },
    [],
  );

  const milliseconds = merged.reduce(
    (total, interval) => total + Math.max(0, interval.end - interval.start),
    0,
  );
  const years = milliseconds / (1000 * 60 * 60 * 24 * 365.25);
  return Math.round(years * 100) / 100;
};

export const parseResumeText = (rawText: string): ParsedResume => {
  const lines = cleanLines(rawText);
  const experiences = extractExperiences(lines);

  return {
    candidateName: extractName(lines),
    email: rawText.match(EMAIL_PATTERN)?.[0]?.toLowerCase() ?? null,
    phone: extractPhone(rawText),
    location: extractLocation(lines),
    totalExperience: calculateTotalExperience(experiences),
    skills: extractSkills(rawText),
    education: extractEducation(lines),
    experiences,
  };
};
