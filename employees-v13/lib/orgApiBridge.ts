/**
 * Maps Studio employees-v13 org models ↔ ERP Turso API DTOs.
 */
import {
  createDepartment,
  deleteDepartment,
  fetchDepartments,
  updateDepartment,
  type DepartmentDto,
} from '@/lib/api/departments';
import {
  createHrSection,
  deleteHrSection,
  fetchHrSections,
  updateHrSection,
  type HrSectionDto,
} from '@/lib/api/hr-sections';
import { jobTitlesApi, type JobTitleDto } from '@/lib/api/job-titles';
import { employeeGroupsApi, type EmployeeGroupDto } from '@/lib/api/employee-groups';

export type StudioDepartment = {
  id: string;
  nameEn: string;
  nameAr: string;
  managerEn: string;
  managerAr: string;
};

export type StudioSection = {
  id: string;
  deptId: string;
  nameEn: string;
  nameAr: string;
};

export type StudioJobTitle = {
  id: string;
  titleEn: string;
  titleAr: string;
  grade: string;
};

export type StudioEmployeeGroup = {
  id: string;
  nameEn: string;
  nameAr: string;
  color: string;
};

export function deptFromApi(d: DepartmentDto): StudioDepartment {
  return {
    id: d.id,
    nameEn: d.name,
    nameAr: d.name,
    managerEn: d.manager_name || 'Undecided',
    managerAr: d.manager_name || 'غير معين',
  };
}

export function sectionFromApi(s: HrSectionDto): StudioSection {
  return {
    id: s.id,
    deptId: s.department_id,
    nameEn: s.name,
    nameAr: s.name,
  };
}

export function titleFromApi(t: JobTitleDto): StudioJobTitle {
  return {
    id: t.id,
    titleEn: t.name,
    titleAr: t.name,
    grade: t.job_level || 'B',
  };
}

function normalizeStudioGroupColor(raw: string | null | undefined): string {
  const value = (raw || 'blue').trim();
  if (value.startsWith('bg-')) return value;
  return `bg-${value}-500`;
}

export function groupFromApi(g: EmployeeGroupDto): StudioEmployeeGroup {
  return {
    id: g.id,
    nameEn: g.name,
    nameAr: g.name,
    color: normalizeStudioGroupColor(g.color),
  };
}

const ORG_CACHE_KEY = 'mahaly_hr_org_cache_v1';

function readOrgCache() {
  try {
    const raw = sessionStorage.getItem(ORG_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as {
      departments: StudioDepartment[];
      sections: StudioSection[];
      jobTitles: StudioJobTitle[];
      employeeGroups: StudioEmployeeGroup[];
    };
  } catch {
    return null;
  }
}

function writeOrgCache(data: {
  departments: StudioDepartment[];
  sections: StudioSection[];
  jobTitles: StudioJobTitle[];
  employeeGroups: StudioEmployeeGroup[];
}) {
  try {
    sessionStorage.setItem(ORG_CACHE_KEY, JSON.stringify(data));
  } catch {
    /* ignore */
  }
}

export function peekOrgCache() {
  return readOrgCache();
}

export async function loadOrgStructure() {
  const cached = readOrgCache();
  // Parallel compact fetches (UI already paints from peekOrgCache before await).
  const settled = await Promise.allSettled([
    fetchDepartments({ compact: true }),
    fetchHrSections(),
    jobTitlesApi.list(),
    employeeGroupsApi.list(),
  ]);
  const ok = <T,>(i: number): T[] | null =>
    settled[i].status === 'fulfilled'
      ? (settled[i] as PromiseFulfilledResult<T[]>).value
      : null;

  const deptRaw = ok<DepartmentDto>(0);
  const sectRaw = ok<HrSectionDto>(1);
  const titleRaw = ok<JobTitleDto>(2);
  const groupRaw = ok<EmployeeGroupDto>(3);
  if (!deptRaw && !sectRaw && !titleRaw && !groupRaw) {
    if (cached) return cached;
  }

  const data = {
    departments: deptRaw ? deptRaw.map(deptFromApi) : cached?.departments ?? [],
    sections: sectRaw ? sectRaw.map(sectionFromApi) : cached?.sections ?? [],
    jobTitles: titleRaw ? titleRaw.map(titleFromApi) : cached?.jobTitles ?? [],
    employeeGroups: groupRaw ? groupRaw.map(groupFromApi) : cached?.employeeGroups ?? [],
  };
  writeOrgCache(data);
  return data;
}

function patchOrgCache(
  patch: Partial<{
    departments: StudioDepartment[];
    sections: StudioSection[];
    jobTitles: StudioJobTitle[];
    employeeGroups: StudioEmployeeGroup[];
  }>,
) {
  const cur = readOrgCache() || {
    departments: [] as StudioDepartment[],
    sections: [] as StudioSection[],
    jobTitles: [] as StudioJobTitle[],
    employeeGroups: [] as StudioEmployeeGroup[],
  };
  writeOrgCache({ ...cur, ...patch });
}

export async function saveDepartment(input: {
  id?: string;
  name: string;
  manager_name: string;
}): Promise<StudioDepartment> {
  const saved = input.id
    ? deptFromApi(
        await updateDepartment(input.id, {
          name: input.name,
          manager_name: input.manager_name,
        }),
      )
    : deptFromApi(
        await createDepartment({
          name: input.name,
          manager_name: input.manager_name,
        }),
      );
  const cur = readOrgCache();
  const departments = cur?.departments ? [...cur.departments] : [];
  const idx = departments.findIndex((d) => d.id === saved.id);
  if (idx >= 0) departments[idx] = saved;
  else departments.push(saved);
  patchOrgCache({ departments });
  return saved;
}

export async function removeDepartment(id: string) {
  await deleteDepartment(id);
  const cur = readOrgCache();
  if (cur) patchOrgCache({ departments: cur.departments.filter((d) => d.id !== id) });
}

export async function saveSection(input: {
  id?: string;
  department_id: string;
  name: string;
}): Promise<StudioSection> {
  const saved = input.id
    ? sectionFromApi(await updateHrSection(input.id, { name: input.name }))
    : sectionFromApi(
        await createHrSection({
          department_id: input.department_id,
          name: input.name,
        }),
      );
  const cur = readOrgCache();
  const sections = cur?.sections ? [...cur.sections] : [];
  const idx = sections.findIndex((s) => s.id === saved.id);
  if (idx >= 0) sections[idx] = saved;
  else sections.push(saved);
  patchOrgCache({ sections });
  return saved;
}

export async function removeSection(id: string) {
  await deleteHrSection(id);
  const cur = readOrgCache();
  if (cur) patchOrgCache({ sections: cur.sections.filter((s) => s.id !== id) });
}

export async function saveJobTitle(input: {
  id?: string;
  name: string;
  job_level: string;
}): Promise<StudioJobTitle> {
  const saved = input.id
    ? titleFromApi(
        await jobTitlesApi.update(input.id, {
          name: input.name,
          job_level: input.job_level,
        }),
      )
    : titleFromApi(
        await jobTitlesApi.create({
          name: input.name,
          job_level: input.job_level,
        }),
      );
  const cur = readOrgCache();
  const jobTitles = cur?.jobTitles ? [...cur.jobTitles] : [];
  const idx = jobTitles.findIndex((t) => t.id === saved.id);
  if (idx >= 0) jobTitles[idx] = saved;
  else jobTitles.push(saved);
  patchOrgCache({ jobTitles });
  return saved;
}

export async function removeJobTitle(id: string) {
  await jobTitlesApi.remove(id);
  const cur = readOrgCache();
  if (cur) patchOrgCache({ jobTitles: cur.jobTitles.filter((t) => t.id !== id) });
}

export async function saveEmployeeGroup(input: {
  id?: string;
  name: string;
  color: string;
}): Promise<StudioEmployeeGroup> {
  const saved = input.id
    ? groupFromApi(
        await employeeGroupsApi.update(input.id, {
          name: input.name,
          color: input.color,
        }),
      )
    : groupFromApi(
        await employeeGroupsApi.create({
          name: input.name,
          color: input.color,
        }),
      );
  const cur = readOrgCache();
  const employeeGroups = cur?.employeeGroups ? [...cur.employeeGroups] : [];
  const idx = employeeGroups.findIndex((g) => g.id === saved.id);
  if (idx >= 0) employeeGroups[idx] = saved;
  else employeeGroups.push(saved);
  patchOrgCache({ employeeGroups });
  return saved;
}

export async function removeEmployeeGroup(id: string) {
  await employeeGroupsApi.remove(id);
  const cur = readOrgCache();
  if (cur) patchOrgCache({ employeeGroups: cur.employeeGroups.filter((g) => g.id !== id) });
}
