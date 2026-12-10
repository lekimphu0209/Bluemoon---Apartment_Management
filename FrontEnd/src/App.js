import './assets/css/App.css';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ChakraProvider } from '@chakra-ui/react';
import initialTheme from './theme/theme';
import { useState } from 'react';
import SpecLayout from './views/spec/SpecLayout';
import SpecSignIn from './views/spec/SignIn';
import DashboardPage from './views/spec/DashboardPage';
import AccountPage from './views/spec/AccountPage';
import ComingSoonPage from './views/spec/ComingSoonPage';
import { FeeTypeListPage, FeeTypeFormPage, FeeTypeDetailPage } from './views/spec/FeeTypePages';
import { ApartmentListPage, ApartmentFormPage, ApartmentDetailPage } from './views/spec/ApartmentPages';
import { ResidentListPage, ResidentFormPage, ResidentDetailPage } from './views/spec/ResidentPages';
import { FeeRecordPage } from './views/spec/FeeRecordPage';
import ResidencyPage from './views/spec/ResidencyPage';
import StatisticsPage from './views/spec/StatisticsPage';

export default function Main() {
  const [currentTheme] = useState(initialTheme);

  return (
    <ChakraProvider theme={currentTheme}>
      <Routes>
        {/* ===== BlueMoon spec UI (v2) ===== */}
        <Route path="/dang-nhap" element={<SpecSignIn />} />
        <Route path="/app" element={<SpecLayout />}>
          <Route index element={<Navigate to="/app/tong-quan" replace />} />
          <Route path="tong-quan" element={<DashboardPage />} />
          <Route path="tai-khoan" element={<AccountPage />} />
          <Route path="khoan-thu" element={<FeeTypeListPage />} />
          <Route path="khoan-thu/tao" element={<FeeTypeFormPage />} />
          <Route path="khoan-thu/:id" element={<FeeTypeDetailPage />} />
          <Route path="can-ho" element={<ApartmentListPage />} />
          <Route path="can-ho/tao" element={<ApartmentFormPage />} />
          <Route path="can-ho/:id" element={<ApartmentDetailPage />} />
          <Route path="nguoi-dan" element={<ResidentListPage />} />
          <Route path="nguoi-dan/tao" element={<ResidentFormPage />} />
          <Route path="nguoi-dan/:id" element={<ResidentDetailPage />} />
          <Route path="thu-phi" element={<FeeRecordPage />} />
          <Route path="bien-dong" element={<ResidencyPage />} />
          <Route path="thong-ke" element={<StatisticsPage />} />
          <Route path="*" element={<ComingSoonPage title="Không tìm thấy trang" description="Đường dẫn không tồn tại." />} />
        </Route>

        {/* ===== Giao dien cu (Horizontal UI) -> chuyen ve BlueMoon v2 ===== */}
        <Route path="/auth/*" element={<Navigate to="/dang-nhap" replace />} />
        <Route path="/admin/*" element={<Navigate to="/app/tong-quan" replace />} />
        <Route path="/user/*" element={<Navigate to="/app/tong-quan" replace />} />
        <Route path="/rtl/*" element={<Navigate to="/app/tong-quan" replace />} />

        <Route path="/" element={<Navigate to="/dang-nhap" replace />} />
        <Route path="*" element={<Navigate to="/dang-nhap" replace />} />
      </Routes>
    </ChakraProvider>
  );
}
