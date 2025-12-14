import { useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import {  lazy } from "react";

import Login from './pages/authentification/Login';
import Register from './pages/authentification/Register';
import ForgotPassword from './pages/authentification/ForgotPassword';
import ResetPassword from './pages/authentification/ResetPassword';
import VerifyEmail from './pages/authentification/VerifyEmail';
import EmailVerified from './pages/authentification/EmailVerified';

import { SidebarProvider } from "./components/layout/SidebarContext"; 
import { ThemeProvider } from "./components/common/themeContext";

import MainPage from './pages/Landing page/MainPage';
import HelloVelya from './pages/HelloVelya';
import Home from './components/home/Home';
import UserProfilePage from './pages/UserProfilePage';

import AppLayout from './components/layout/AppLayout';

const ImportData = lazy(() => import("./pages/Excel/ImportData"));
const ListOrdersPage = lazy(() => import("./pages/Data/ListOrdersPage"));
const WhatsAppConnectionPage = lazy(() => import("./pages/WhatsApp/WhatsAppConnectionPage"));
const CreateOfferPage = lazy(() => import("./pages/Offer/CreateOfferPage"));
const OffersListPage = lazy(() => import("./pages/Offer/OffersListPage"));
const CreateMessages = lazy(() => import("./pages/Message/CreateMessages"));
const MessagesListPage = lazy(() => import("./pages/Message/MessagesListPage"));
const Produit = lazy(() => import("./pages/Product/Produit"));
const Detail = lazy(() => import("./pages/Product/Detail"));
const Productl = lazy(() => import("./pages/Product/DetailProductPage"));
const CreateProductPage = lazy(() => import("./pages/Product/CreateProductPage"));
const FaqManager = lazy(() => import("./pages/FAQ/FaqManager"));
const ContactPage = lazy(() => import("./pages/Contact/ContactPage"));

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');

  const handleLogin = (newToken) => {
    setToken(newToken);
    localStorage.setItem('token', newToken);
  };

  const handleLogout = () => {
    setToken('');
    localStorage.removeItem('token');
  };

  return (
    <ThemeProvider>

    <Router>
    <SidebarProvider>
    <main className="relative min-h-screen w-screen overflow-x-hidden">

      <Routes>

         <Route index element={<MainPage />} />


        <Route path="/login"   element={<Login onLogin={handleLogin} />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/email-verified" element={<EmailVerified />} />
        <Route path="/contact" element={<ContactPage />} />





    

        <Route element={<AppLayout token={token} onLogout={handleLogout} />}>
              <Route path="/dashboard" element={<HelloVelya />} />
                <Route path="/home" element={<Home token={token} />} />
              <Route path="/profile" element={<UserProfilePage token={token} />} />
              <Route path="/users/:userId" element={<UserProfilePage token={token} />} />

                {/* Data Routes */}
                <Route path="importData" element={<ImportData token={token} />} />
                <Route path="listOrdersPage" element={<ListOrdersPage token={token} />} />

                  {/* WhatsApp Route */}
                  <Route path="whatsapp" element={<WhatsAppConnectionPage />} />

                  {/* Offer Routes */}
                <Route path="createOffer" element={<CreateOfferPage token={token} />} />
                <Route path="offers/edit/:id/:id_user" element={<CreateOfferPage token={token} />} />
                <Route path="offersListPage" element={<OffersListPage token={token} />} />

                  {/* Message Routes */}
                <Route path="createMessages" element={<CreateMessages token={token} />} />
                <Route path="/messages/edit/:id/:iduser" element={<CreateMessages token={token} />} />
                <Route path="MessagesListPage" element={<MessagesListPage token={token} />} />

                  {/* Product Routes */}
                <Route path="produitDetail/:SKU" element={<Productl token={token} />} />
                <Route path="produit" element={<Produit token={token} />} />
                <Route path="produit/:SKU" element={<Detail token={token} />} />
                <Route path="createProduct" element={<CreateProductPage token={token} />} />

                  {/* FAQ Route */}
                <Route path="faq" element={<FaqManager token={token} />} />


            </Route>
      </Routes>
    </main>
    </SidebarProvider>
    </Router>
    </ThemeProvider>
  );
}

export default App;