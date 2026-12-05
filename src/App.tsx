import { Routes, Route } from "react-router-dom";
import { PublicLayout } from "./layouts/PublicLayout";
import { DashboardLayout } from "./layouts/DashboardLayout";
import Home from "./pages/Home";
import FindHelp from "./pages/FindHelp";
import Organizations from "./pages/Organizations";
import OrganizationProfile from "./pages/OrganizationProfile";
import Updates from "./pages/Updates";
import EventDetail from "./pages/EventDetail";
import { PostDetail, AnnouncementDetail } from "./pages/Detail";
import { Awareness, AwarenessArticle } from "./pages/Awareness";
import Emergency from "./pages/Emergency";
import Search from "./pages/Search";
import OrgLogin from "./pages/auth/OrgLogin";
import OrgRegister from "./pages/auth/OrgRegister";
import VerifyEmail from "./pages/auth/VerifyEmail";
import { About, Privacy, NotFound } from "./pages/Static";
import { OrgHome, MyProfile, ManagePosts, ManageAnnouncements, ManageEvents, ManageReviews, OrgSettings } from "./pages/dashboard/Dashboard";
import { AdminLayout, AdminOverview, AdminVerifications, AdminModeration, AdminEmergencyPage } from "./pages/admin/Admin";

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="find-help" element={<FindHelp />} />
        <Route path="organizations" element={<Organizations />} />
        <Route path="organizations/:slug" element={<OrganizationProfile />} />
        <Route path="updates" element={<Updates />} />
        <Route path="posts/:id" element={<PostDetail />} />
        <Route path="announcements/:id" element={<AnnouncementDetail />} />
        <Route path="events/:id" element={<EventDetail />} />
        <Route path="awareness" element={<Awareness />} />
        <Route path="awareness/:slug" element={<AwarenessArticle />} />
        <Route path="emergency" element={<Emergency />} />
        <Route path="search" element={<Search />} />
        <Route path="about" element={<About />} />
        <Route path="privacy" element={<Privacy />} />
        <Route path="login" element={<OrgLogin />} />
        <Route path="register" element={<OrgRegister />} />
        <Route path="verify-email" element={<VerifyEmail />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="dashboard" element={<DashboardLayout />}>
        <Route index element={<OrgHome />} />
        <Route path="profile" element={<MyProfile />} />
        <Route path="posts" element={<ManagePosts />} />
        <Route path="announcements" element={<ManageAnnouncements />} />
        <Route path="events" element={<ManageEvents />} />
        <Route path="reviews" element={<ManageReviews />} />
        <Route path="settings" element={<OrgSettings />} />
      </Route>

      <Route path="admin" element={<AdminLayout />}>
        <Route index element={<AdminOverview />} />
        <Route path="verifications" element={<AdminVerifications />} />
        <Route path="moderation" element={<AdminModeration />} />
        <Route path="emergency" element={<AdminEmergencyPage />} />
      </Route>
    </Routes>
  );
}
