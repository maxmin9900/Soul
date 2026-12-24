export type PositionStatus = 'Filled' | 'Hiring' | 'Vacant';

export interface JobPosition {
  title: string;
  titleFa: string;
  salaryMin?: number;
  salaryMax?: number;
  experienceMin?: number;
  ageMin?: number;
  ageMax?: number;
  educationDegree?: string;
  fieldOfStudy?: string;
  fieldOfStudyFa?: string;
  keySkills: string[];
  updatedAt?: string;
  updatedBy?: string;
}

export interface Position {
  id: string;
  title: string;
  titleFa: string;
  status: PositionStatus;
  employeeName?: string;
  employeeNameFa?: string;
  avatar?: string;
  jobPosition?: JobPosition;
  note?: string;
}

export interface Team {
  id: string;
  name: string;
  nameFa: string;
  managerPosition: Position;
  positions: Position[];
}

export interface Department {
  id: string;
  name: string;
  nameFa: string;
  managerPosition: Position;
  teams: Team[];
}

export interface OrgRoot {
  ceoPosition: Position;
  departments: Department[];
}

export const orgData: OrgRoot = {
  ceoPosition: {
    id: 'pos-ceo',
    title: 'Chief Executive Officer',
    titleFa: 'مدیرعامل',
    status: 'Filled',
    employeeName: 'Arash Karimi',
    employeeNameFa: 'آرش کریمی',
    avatar: 'AK',
  },
  departments: [
    {
      id: 'dept-eng',
      name: 'Engineering',
      nameFa: 'مهندسی',
      managerPosition: {
        id: 'pos-cto',
        title: 'Chief Technology Officer',
        titleFa: 'مدیر فناوری',
        status: 'Filled',
        employeeName: 'Sina Ahmadi',
        employeeNameFa: 'سینا احمدی',
        avatar: 'SA',
      },
      teams: [
        {
          id: 'team-frontend',
          name: 'Frontend Team',
          nameFa: 'تیم فرانت‌اند',
          managerPosition: {
            id: 'pos-fe-lead',
            title: 'Frontend Lead',
            titleFa: 'سرپرست فرانت‌اند',
            status: 'Filled',
            employeeName: 'Negar Hosseini',
            employeeNameFa: 'نگار حسینی',
            avatar: 'NH',
          },
          positions: [
            { id: 'pos-fe-1', title: 'React Developer', titleFa: 'توسعه‌دهنده React', status: 'Filled', employeeName: 'Reza Moradi', employeeNameFa: 'رضا مرادی', avatar: 'RM' },
            { id: 'pos-fe-2', title: 'React Developer', titleFa: 'توسعه‌دهنده React', status: 'Filled', employeeName: 'Sara Nazari', employeeNameFa: 'سارا نظری', avatar: 'SN' },
            { id: 'pos-ui-1', title: 'UI/UX Designer', titleFa: 'طراح UI/UX', status: 'Hiring', jobPosition: { title: 'UI/UX Designer', titleFa: 'طراح UI/UX', salaryMin: 3500, salaryMax: 5000, experienceMin: 2, ageMin: 22, ageMax: 35, educationDegree: 'Bachelor', fieldOfStudy: 'Design / HCI', fieldOfStudyFa: 'طراحی / HCI', keySkills: ['Figma', 'User Research', 'Prototyping', 'Design Systems'], updatedAt: '2026-08-14', updatedBy: 'Sina Ahmadi' } },
          ],
        },
        {
          id: 'team-backend',
          name: 'Backend Team',
          nameFa: 'تیم بک‌اند',
          managerPosition: {
            id: 'pos-be-lead',
            title: 'Backend Lead',
            titleFa: 'سرپرست بک‌اند',
            status: 'Filled',
            employeeName: 'Dariush Fard',
            employeeNameFa: 'داریوش فرد',
            avatar: 'DF',
          },
          positions: [
            { id: 'pos-be-1', title: 'Node.js Developer', titleFa: 'توسعه‌دهنده Node.js', status: 'Filled', employeeName: 'Maryam Jalili', employeeNameFa: 'مریم جلیلی', avatar: 'MJ' },
            { id: 'pos-be-2', title: 'DevOps Engineer', titleFa: 'مهندس DevOps', status: 'Vacant', jobPosition: { title: 'DevOps Engineer', titleFa: 'مهندس DevOps', salaryMin: 4000, salaryMax: 6000, experienceMin: 3, ageMin: 24, ageMax: 40, educationDegree: 'Bachelor', fieldOfStudy: 'Computer Science', fieldOfStudyFa: 'علوم کامپیوتر', keySkills: ['Docker', 'Kubernetes', 'CI/CD', 'AWS'], updatedAt: '2026-07-20', updatedBy: 'Dariush Fard' } },
            { id: 'pos-be-3', title: 'QA Engineer', titleFa: 'مهندس QA', status: 'Filled', employeeName: 'Ali Rezaei', employeeNameFa: 'علی رضایی', avatar: 'AR' },
          ],
        },
      ],
    },
    {
      id: 'dept-marketing',
      name: 'Marketing',
      nameFa: 'بازاریابی',
      managerPosition: {
        id: 'pos-marketing-dir',
        title: 'Marketing Director',
        titleFa: 'مدیر بازاریابی',
        status: 'Hiring',
      },
      teams: [
        {
          id: 'team-content',
          name: 'Content Team',
          nameFa: 'تیم محتوا',
          managerPosition: {
            id: 'pos-content-lead',
            title: 'Content Lead',
            titleFa: 'سرپرست محتوا',
            status: 'Filled',
            employeeName: 'Leila Shirazi',
            employeeNameFa: 'لیلا شیرازی',
            avatar: 'LS',
          },
          positions: [
            { id: 'pos-writer-1', title: 'Content Writer', titleFa: 'نویسنده محتوا', status: 'Filled', employeeName: 'Parisa Tehrani', employeeNameFa: 'پریسا تهرانی', avatar: 'PT' },
            { id: 'pos-seo-1', title: 'SEO Specialist', titleFa: 'متخصص سئو', status: 'Vacant' },
          ],
        },
        {
          id: 'team-brand',
          name: 'Brand Team',
          nameFa: 'تیم برند',
          managerPosition: {
            id: 'pos-brand-lead',
            title: 'Brand Lead',
            titleFa: 'سرپرست برند',
            status: 'Filled',
            employeeName: 'Kamran Sadeghi',
            employeeNameFa: 'کامران صادقی',
            avatar: 'KS',
          },
          positions: [
            { id: 'pos-graphic-1', title: 'Graphic Designer', titleFa: 'طراح گرافیک', status: 'Hiring' },
            { id: 'pos-social-1', title: 'Social Media Manager', titleFa: 'مدیر شبکه‌های اجتماعی', status: 'Filled', employeeName: 'Fatemeh Moosavi', employeeNameFa: 'فاطمه موسوی', avatar: 'FM' },
          ],
        },
      ],
    },
    {
      id: 'dept-finance',
      name: 'Finance',
      nameFa: 'مالی',
      managerPosition: {
        id: 'pos-cfo',
        title: 'Chief Financial Officer',
        titleFa: 'مدیر مالی',
        status: 'Filled',
        employeeName: 'Bahram Jafari',
        employeeNameFa: 'بهرام جعفری',
        avatar: 'BJ',
      },
      teams: [
        {
          id: 'team-accounting',
          name: 'Accounting Team',
          nameFa: 'تیم حسابداری',
          managerPosition: {
            id: 'pos-acc-lead',
            title: 'Accounting Lead',
            titleFa: 'سرپرست حسابداری',
            status: 'Filled',
            employeeName: 'Hamed Rostami',
            employeeNameFa: 'حامد رستمی',
            avatar: 'HR',
          },
          positions: [
            { id: 'pos-acc-1', title: 'Senior Accountant', titleFa: 'حسابدار ارشد', status: 'Filled', employeeName: 'Zahra Mousavi', employeeNameFa: 'زهرا موسوی', avatar: 'ZM' },
            { id: 'pos-acc-2', title: 'Accountant', titleFa: 'حسابدار', status: 'Vacant' },
          ],
        },
      ],
    },
  ],
};

export function getOrgStats(org: OrgRoot) {
  let filled = 0, hiring = 0, vacant = 0;
  function countPos(p: Position) {
    if (p.status === 'Filled') filled++;
    else if (p.status === 'Hiring') hiring++;
    else vacant++;
  }
  countPos(org.ceoPosition);
  org.departments.forEach(d => {
    countPos(d.managerPosition);
    d.teams.forEach(t => {
      countPos(t.managerPosition);
      t.positions.forEach(countPos);
    });
  });
  return { total: filled + hiring + vacant, filled, hiring, vacant };
}
