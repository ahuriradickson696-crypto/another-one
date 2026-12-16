import { RouterProvider, useRouter } from '@/router/Router';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ApplyProvider } from '@/components/ApplyContext';
import { FloatingApplyButton } from '@/components/FloatingApplyButton';
import { FloatingVideoBox } from '@/components/FloatingVideoBox';
import { WhatsAppButton } from '@/components/WhatsAppButton';
import { NewsletterStrip } from '@/components/NewsletterStrip';
import { ApplyFab } from '@/components/ApplyFab';
import { MotionEffects } from '@/components/MotionEffects';
import { MobileTabBar } from '@/components/MobileTabBar';
import { InstallPrompt } from '@/components/InstallPrompt';
import { Home } from '@/pages/Home';
import { Admissions } from '@/pages/Admissions';
import { Research } from '@/pages/Research';
import { StudentLife } from '@/pages/StudentLife';
import { Staff } from '@/pages/Staff';
import { Programmes } from '@/pages/Programmes';
import { SchoolProgrammes } from '@/pages/SchoolProgrammes';
import { Anthem } from '@/pages/Anthem';
import { Graduation } from '@/pages/Graduation';
import { Library } from '@/pages/Library';
import { Fees } from '@/pages/Fees';
import { About } from '@/pages/About';
import { News } from '@/pages/News';
import { Events } from '@/pages/Events';
import { Contact } from '@/pages/Contact';

import { UndergraduateStudy } from '@/pages/study/UndergraduateStudy';
import { PostgraduateStudy } from '@/pages/study/PostgraduateStudy';
import { OnlineLearning } from '@/pages/study/OnlineLearning';
import { InternationalStudy } from '@/pages/study/InternationalStudy';
import { CourseFinder } from '@/pages/study/CourseFinder';

import { HowToApply } from '@/pages/admissions/HowToApply';
import { EntryRequirements } from '@/pages/admissions/EntryRequirements';
import { InternationalAdmissions } from '@/pages/admissions/InternationalAdmissions';
import { CreditTransfer } from '@/pages/admissions/CreditTransfer';
import { Scholarships } from '@/pages/admissions/Scholarships';
import { CampusVisits } from '@/pages/admissions/CampusVisits';

import { ResearchCentres } from '@/pages/research/ResearchCentres';
import { PhdOpportunities } from '@/pages/research/PhdOpportunities';
import { Publications } from '@/pages/research/Publications';

import { Accommodation } from '@/pages/studentlife/Accommodation';
import { HealthWellbeing } from '@/pages/studentlife/HealthWellbeing';
import { SportsRecreation } from '@/pages/studentlife/SportsRecreation';
import { CareerServices } from '@/pages/studentlife/CareerServices';

import { Leadership } from '@/pages/about/Leadership';
import { Campus } from '@/pages/about/Campus';
import { Campus3D } from '@/pages/about/Campus3D';
import { Alumni } from '@/pages/about/Alumni';
import { Careers } from '@/pages/about/Careers';
import { OrgChart } from '@/pages/about/OrgChart';

import { Directory } from '@/pages/contact/Directory';
import { CampusSafety } from '@/pages/contact/CampusSafety';
import { Gallery } from '@/pages/Gallery';
import { AcademicCalendar } from '@/pages/AcademicCalendar';
import { Privacy } from '@/pages/Privacy';
import { Terms } from '@/pages/Terms';
import { Policies } from '@/pages/about/Policies';
import { AnnualReports } from '@/pages/about/AnnualReports';
import { JoiningInstructions } from '@/pages/admissions/JoiningInstructions';
import { StudentGuild } from '@/pages/studentlife/StudentGuild';
import { InnovationHub } from '@/pages/studentlife/InnovationHub';
import { Conferences } from '@/pages/research/Conferences';
import { Journals } from '@/pages/research/Journals';
import { Offices } from '@/pages/offices/Offices';
import { CommunityEngagement } from '@/pages/studentlife/CommunityEngagement';
import { Timetables } from '@/pages/studentlife/Timetables';
import { GraduationLists } from '@/pages/studentlife/GraduationLists';

import { Downloads } from '@/pages/Downloads';

import { StrategicPlan } from '@/pages/strategic/StrategicPlan';
import { Museums } from '@/pages/Museums';
import { OpenDays } from '@/pages/OpenDays';
import { Glossary } from '@/pages/Glossary';
import { EqualityPolicy } from '@/pages/policies/EqualityPolicy';
import { FreedomOfSpeech } from '@/pages/policies/FreedomOfSpeech';
import { ModernSlavery } from '@/pages/policies/ModernSlavery';
import { Gdpr } from '@/pages/policies/Gdpr';
import { ProspectiveUndergraduates } from '@/pages/prospective/Undergraduates';
import { ProspectiveGraduates } from '@/pages/prospective/Graduates';
import { LifelongLearning } from '@/pages/prospective/LifelongLearning';
import { ProspectiveOnline } from '@/pages/prospective/OnlineLearning';
import { CurrentStudents } from '@/pages/current/Students';
import { CurrentStaff } from '@/pages/current/StaffPortal';
import { Visitors } from '@/pages/Visitors';
import { Media } from '@/pages/Media';
import { Teachers } from '@/pages/Teachers';
import { Business } from '@/pages/Business';
import { CampusMap } from '@/pages/utilities/Map';
import { AccessGuide } from '@/pages/utilities/AccessGuide';
import { Giving } from '@/pages/utilities/Giving';
import { LegalAccessibility } from '@/pages/legal/Accessibility';
import { LegalCookies } from '@/pages/legal/Cookies';
import { Study } from '@/pages/Study';
import { BoardOfDirectors } from '@/pages/about/BoardOfDirectors';
import { UniversityCouncil } from '@/pages/about/UniversityCouncil';
import { OfficeOfTheViceChancellor } from '@/pages/about/OfficeOfTheViceChancellor';
import { LeadershipStats } from '@/pages/about/LeadershipStats';
import { GuildCabinet } from '@/pages/GuildCabinet';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { CookieConsent } from '@/components/CookieConsent';
import { BackToTop } from '@/components/BackToTop';
import { NotFound } from '@/pages/NotFound';
import { NewsArticle } from '@/pages/NewsArticle';
import { Learn } from '@/learn/Learn';
import { ProgrammeDetail } from '@/pages/ProgrammeDetail';
import { TrackApplication } from '@/pages/admissions/TrackApplication';
import { ExamsResults } from '@/pages/current/ExamsResults';
import { AppealsComplaints } from '@/pages/current/AppealsComplaints';
import { StudentHandbook } from '@/pages/current/StudentHandbook';
import { AccessToInformation } from '@/pages/legal/AccessToInformation';
import { ResearchImpact } from '@/pages/research/ResearchImpact';
import { Lectures } from '@/pages/Lectures';
import '@/extra.css';

function Routes() {
  const { path } = useRouter();

  const renderPage = () => {
    const article = path.match(/^\/news\/([a-z0-9-]+)$/);
    if (article) return <NewsArticle id={article[1]} />;
    const degree = path.match(/^\/programmes\/([a-z0-9-]+)\/([a-z0-9-]+)$/);
    if (degree) return <ProgrammeDetail schoolId={degree[1]} programmeId={degree[2]} />;
  // AVIU Learn (e-learning) handles every /learn address itself
  if (path === '/learn' || path.startsWith('/learn/')) return <Learn />;
    switch (path) {
      case '/programs':
      case '/programs/undergraduate':
      case '/study':
        return <UndergraduateStudy />;
      case '/study/undergraduate':
        return <UndergraduateStudy />;
      case '/programs/postgraduate':
      case '/study/postgraduate':
        return <PostgraduateStudy />;
      case '/programs/online':
      case '/study/online':
        return <OnlineLearning />;
      case '/programs/international':
      case '/study/international':
        return <InternationalStudy />;
      case '/programs/course-finder':
      case '/study/course-finder':
        return <CourseFinder />;

      case '/admissions':
        return <Admissions />;
      case '/admissions/how-to-apply':
        return <HowToApply />;
      case '/admissions/entry-requirements':
        return <EntryRequirements />;
      case '/admissions/international':
        return <InternationalAdmissions />;
      case '/admissions/credit-transfer':
        return <CreditTransfer />;
      case '/admissions/scholarships':
        return <Scholarships />;
      case '/admissions/campus-visits':
        return <CampusVisits />;

      case '/research':
        return <Research />;
      case '/research/centres':
        return <ResearchCentres />;
      case '/research/phd-opportunities':
        return <PhdOpportunities />;
      case '/research/publications':
        return <Publications />;

      case '/student-life':
        return <StudentLife />;
      case '/student-life/accommodation':
        return <Accommodation />;
      case '/student-life/health':
        return <HealthWellbeing />;
      case '/student-life/sports':
        return <SportsRecreation />;
      case '/student-life/careers':
        return <CareerServices />;

      case '/staff':
        return <Staff />;
      case '/library':
        return <Library />;
      case '/fees':
        return <Fees />;

      case '/about':
        return <About />;
      case '/about/leadership':
        return <Leadership />;
      case '/about/board-of-directors':
        return <BoardOfDirectors />;
      case '/about/university-council':
        return <UniversityCouncil />;
      case '/about/vice-chancellor':
        return <OfficeOfTheViceChancellor />;
      case '/about/leadership-stats':
        return <LeadershipStats />;
      case '/student-life/guild-cabinet':
        return <GuildCabinet />;
      case '/study/catalogue':
        return <Study />;
      case '/about/campus/3d':
        return <Campus3D />;
      case '/about/campus':
        return <Campus />;
      case '/about/alumni':
        return <Alumni />;
      case '/about/careers':
        return <Careers />;
      case '/about/organisation':
        return <OrgChart />;
      case '/about/policies':
        return <Policies />;
      case '/about/annual-reports':
        return <AnnualReports />;
      case '/admissions/joining-instructions':
        return <JoiningInstructions />;
      case '/student-life/guild':
        return <StudentGuild />;
      case '/student-life/innovation-hub':
        return <InnovationHub />;
      case '/student-life/community-engagement':
        return <CommunityEngagement />;
      case '/student-life/timetables':
        return <Timetables />;
      case '/student-life/graduation-lists':
        return <GraduationLists />;

      case '/research/conferences':
        return <Conferences />;
      case '/research/journals':
        return <Journals />;
      case '/offices':
        return <Offices />;

      case '/news':
        return <News />;
      case '/events':
        return <Events />;

      case '/contact':
        return <Contact />;
      case '/contact/directory':
        return <Directory />;
      case '/contact/campus-safety':
        return <CampusSafety />;

      case '/gallery':
        return <Gallery />;
      case '/academic-calendar':
        return <AcademicCalendar />;
      case '/privacy':
        return <Privacy />;
      case '/terms':
        return <Terms />;
      case '/downloads':
        return <Downloads />;

      
      case '/strategic-plan':
        return <StrategicPlan />;
      case '/museums':
        return <Museums />;
      case '/open-days':
        return <OpenDays />;
      case '/glossary':
        return <Glossary />;
      case '/equality-policy':
        return <EqualityPolicy />;
      case '/freedom-of-speech':
        return <FreedomOfSpeech />;
      case '/modern-slavery-statement':
        return <ModernSlavery />;
      case '/gdpr':
        return <Gdpr />;
      case '/prospective/undergraduates':
        return <ProspectiveUndergraduates />;
      case '/prospective/graduates':
        return <ProspectiveGraduates />;
      case '/prospective/lifelong-learning':
        return <LifelongLearning />;
      case '/prospective/online-learning':
        return <ProspectiveOnline />;
      case '/current/students':
        return <CurrentStudents />;
      case '/current/staff':
        return <CurrentStaff />;
      case '/visitors':
        return <Visitors />;
      case '/media':
        return <Media />;
      case '/teachers':
        return <Teachers />;
      case '/business':
        return <Business />;
      case '/map':
        return <CampusMap />;
      case '/access-guide':
        return <AccessGuide />;
      case '/giving':
        return <Giving />;
      case '/admissions/track':
        return <TrackApplication />;
      case '/students/exams-results':
        return <ExamsResults />;
      case '/students/appeals-complaints':
        return <AppealsComplaints />;
      case '/students/handbook':
        return <StudentHandbook />;
      case '/access-to-information':
        return <AccessToInformation />;
      case '/research/impact':
        return <ResearchImpact />;
      case '/lectures':
        return <Lectures />;
      case '/legal/privacy':
        return <Privacy />;
      case '/legal/accessibility':
        return <LegalAccessibility />;
      case '/legal/cookies':
        return <LegalCookies />;
      case '/fees-and-funding':
        return <Fees />;
      case '/libraries':
        return <Library />;
      case '/jobs':
        return <Careers />;
      case '/term-dates':
        return <AcademicCalendar />;
      case '/alumni':
        return <Alumni />;

      case '/':
        return <Home />;
      case '/programmes':
        return <Programmes />;
      case path.startsWith('/programmes/') ? path : '/no-match':
        return <SchoolProgrammes schoolId={path.replace('/programmes/', '')} />;
      case '/anthem':
      case '/about/anthem':
        return <Anthem />;
      case '/graduation':
        return <Graduation />;
      default:
        return <NotFound />;
    }
  };

  return (
    <div className="site-shell">
      <a
        className="skip-link"
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          const m = document.getElementById('main-content');
          m?.focus();
          m?.scrollIntoView();
        }}
      >
        Skip to main content
      </a>
      
      <MotionEffects />
      <Header />
      <main id="main-content" tabIndex={-1}>
        <ErrorBoundary resetKey={path}>{renderPage()}</ErrorBoundary>
      </main>
      <NewsletterStrip />
      <Footer />
      <BackToTop />
      <ApplyFab />
      <MobileTabBar />
      <InstallPrompt />
      <WhatsAppButton />
      <CookieConsent />
    </div>
  );
}

function App() {
  return (
    <RouterProvider>
      <ApplyProvider>
        <FloatingApplyButton />
        <FloatingVideoBox />
        
        <Routes />
      </ApplyProvider>
    </RouterProvider>
  );
}

export default App;
