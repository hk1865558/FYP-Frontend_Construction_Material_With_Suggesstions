
import {
    Routes,
    Route,
    Navigate,
    useLocation,
} from 'react-router-dom';

import {
    LayoutGrid,
    PlusCircle,
    Folder,
    User,
} from 'lucide-react';

import { useEffect, useState } from 'react';

import api from '../services/api';

import WelcomePage from '../components/common/WelcomePage';

// ==========================================
// ARCHITECT PAGE IMPORTS
// ==========================================

import ArchitectLogin from '../modules/architect/pages/ArchitectLogin';
import ArchitectRegister from '../modules/architect/pages/ArchitectRegister';
import ArchitectDashboardPage from '../modules/architect/pages/ArchitectDashboardPage';
import AddDesignPage from '../modules/architect/pages/AddDesignPage';

import GroundFloorDimensionsPage from '../modules/architect/pages/GroundFloorDimensionsPage';
import FirstFloorDimensionsPage from '../modules/architect/pages/FirstFloorDimensionsPage';
import RoofSlabDetailsPage from '../modules/architect/pages/RoofSlabDetailsPage';

import HouseConstructionBoqPage from '../modules/architect/pages/HouseConstructionBoqPage';

import GroundFloorFinishingPage from '../modules/architect/pages/GroundFloorFinishingPage';
import GroundFloorFinishingPart2Page from '../modules/architect/pages/GroundFloorFinishingPart2Page';

import FirstFloorFinishingPage from '../modules/architect/pages/FirstFloorFinishingPage';
import FirstFloorFinishingPart2Page from '../modules/architect/pages/FirstFloorFinishingPart2Page';

import FinishingBoqPage from '../modules/architect/pages/FinishingBoqPage';

import PreviewDesignPage from '../modules/architect/pages/PreviewDesignPage';
import DesignPublishedPage from '../modules/architect/pages/DesignPublishedPage';
import DesignDetailsPage from '../modules/architect/pages/DesignDetailsPage';
import MyDesignsPage from '../modules/architect/pages/MyDesignsPage';
import ArchitectProfilePage from '../modules/architect/pages/ArchitectProfilePage';

import DashboardLayout from '../layouts/DashboardLayout';

// ==========================================
// CUSTOMER PAGE IMPORTS
// ==========================================

import CustomerLogin from '../modules/customer/pages/CustomerLogin';
import CustomerRegister from '../modules/customer/pages/CustomerRegister';
import CustomerForgotPassword from '../modules/customer/pages/CustomerForgotPassword';
import CustomerResetPassword from '../modules/customer/pages/CustomerResetPassword';

import CustomerDashboardPage from '../modules/customer/pages/CustomerDashboardPage';
import CustomerLayout from '../modules/customer/layouts/CustomerLayout';
import CustomerPlotDimensionsPage from '../modules/customer/pages/CustomerPlotDimensionsPage';
import CustomerDimensionDesignsPage from '../modules/customer/pages/CustomerDimensionDesignsPage';
import CustomerDesignDetailsPage from '../modules/customer/pages/CustomerDesignDetailsPage';
import CustomerProjectsPage from '../modules/customer/pages/CustomerProjectsPage';
import CustomerProjectDetailsPage from '../modules/customer/pages/CustomerProjectDetailsPage';
import CustomerFloorCustomizePage from '../modules/customer/pages/CustomerFloorCustomizePage';
import CustomerFinishingCustomizePage from '../modules/customer/pages/CustomerFinishingCustomizePage';
import CustomerMaterialQualityPage from '../modules/customer/pages/CustomerMaterialQualityPage';
import CustomerBillPage from '../modules/customer/pages/CustomerBillPage';
import CustomerDeliveriesPage from '../modules/customer/pages/CustomerDeliveriesPage';
import CustomerProfilePage from '../modules/customer/pages/CustomerProfilePage';

// ==========================================
// VENDOR PAGE IMPORTS
// ==========================================

import VendorLogin from '../modules/vendor/pages/VendorLogin';
import VendorRegister from '../modules/vendor/pages/VendorRegister';
import VendorLayout from '../modules/vendor/layouts/VendorLayout';
import VendorDashboardPage from '../modules/vendor/pages/VendorDashboardPage';
import VendorMaterialsPage from '../modules/vendor/pages/VendorMaterialsPage';
import VendorVehiclesPage from '../modules/vendor/pages/VendorVehiclesPage';
import VendorLaborPage from '../modules/vendor/pages/VendorLaborPage';
import VendorOrdersPage from '../modules/vendor/pages/VendorOrdersPage';
import VendorProfilePage from '../modules/vendor/pages/VendorProfilePage';

// ==========================================
// ARCHITECT NAVIGATION
// ==========================================

const ARCHITECT_NAV = [
    {
        label: 'Dashboard',
        icon: LayoutGrid,
        to: '/architect/dashboard',
        end: true,
    },
    {
        label: 'Add Design',
        icon: PlusCircle,
        to: '/architect/add-design',
        matchPaths: [
            '/architect/add-design',
            '/architect/ground-floor-dimensions',
            '/architect/first-floor-dimensions',
            '/architect/roof-slab-details',
            '/architect/house-construction-boq',
            '/architect/ground-floor-finishing',
            '/architect/ground-floor-finishing-part2',
            '/architect/first-floor-finishing',
            '/architect/first-floor-finishing-part2',
            '/architect/finishing-boq',
            '/architect/preview-design',
            '/architect/design-published',
        ],
    },
    {
        label: 'My Designs',
        icon: Folder,
        to: '/architect/my-designs',
        matchPaths: [
            '/architect/my-designs',
            '/architect/design-details',
        ],
    },
    {
        label: 'Profile',
        icon: User,
        to: '/architect/profile',
    },
];

// ==========================================
// ARCHITECT NOTIFICATIONS
// ==========================================

const ARCHITECT_NOTIFICATIONS = [
    {
        id: 'n-1',
        text: '5 Marla House received 240 new views.',
    },
    {
        id: 'n-2',
        text: '1 design is currently Pending review.',
    },
];

// ==========================================
// ARCHITECT AUTHENTICATION PROTECTION
// ==========================================

function ArchitectProtectedRoute({ children }) {
    const [status, setStatus] = useState('checking');

    useEffect(() => {
        let isMounted = true;

        const verifyAuthentication = async () => {
            const token = localStorage.getItem('buildmate_token');

            if (!token) {
                if (isMounted) {
                    setStatus('unauthenticated');
                }
                return;
            }

            try {
                const response = await api.get('/auth/me');
                const role = response.data?.user?.role;

                if (role?.toLowerCase() === 'architect') {
                    if (isMounted) {
                        setStatus('authenticated');
                    }
                } else {
                    localStorage.removeItem('buildmate_token');
                    localStorage.removeItem('buildmate_user');

                    if (isMounted) {
                        setStatus('unauthenticated');
                    }
                }
            } catch {
                localStorage.removeItem('buildmate_token');
                localStorage.removeItem('buildmate_user');

                if (isMounted) {
                    setStatus('unauthenticated');
                }
            }
        };

        verifyAuthentication();

        return () => {
            isMounted = false;
        };
    }, []);

    if (status === 'checking') {
        return (
            <div className="flex min-h-screen items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-blue-700" />

                    <p className="mt-4 text-sm font-medium text-gray-600">
                        Verifying your session...
                    </p>
                </div>
            </div>
        );
    }

    if (status === 'unauthenticated') {
        return <Navigate to="/architect/login" replace />;
    }

    return children;
}

// ==========================================
// CUSTOMER AUTHENTICATION PROTECTION
// ==========================================

function CustomerProtectedRoute({ children }) {
    const [status, setStatus] = useState('checking');

    useEffect(() => {
        let isMounted = true;

        const verifyAuthentication = async () => {
            const token = localStorage.getItem('buildmate_token');

            if (!token) {
                if (isMounted) {
                    setStatus('unauthenticated');
                }
                return;
            }

            try {
                const response = await api.get('/auth/me');
                const role = response.data?.user?.role;

                if (role?.toLowerCase() === 'customer') {
                    if (isMounted) {
                        setStatus('authenticated');
                    }
                } else {
                    if (isMounted) {
                        setStatus('unauthenticated');
                    }
                }
            } catch {
                if (isMounted) {
                    setStatus('unauthenticated');
                }
            }
        };

        verifyAuthentication();

        return () => {
            isMounted = false;
        };
    }, []);

    if (status === 'checking') {
        return (
            <div className="flex min-h-screen items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-blue-700" />

                    <p className="mt-4 text-sm font-medium text-gray-600">
                        Verifying your session...
                    </p>
                </div>
            </div>
        );
    }

    if (status === 'unauthenticated') {
        return <Navigate to="/customer/login" replace />;
    }

    return children;
}

// ==========================================
// VENDOR AUTHENTICATION PROTECTION
// ==========================================

function VendorProtectedRoute({ children }) {
    const [status, setStatus] = useState('checking');

    useEffect(() => {
        let isMounted = true;

        const verifyAuthentication = async () => {
            const token = localStorage.getItem('buildmate_token');
            if (!token) {
                if (isMounted) setStatus('unauthenticated');
                return;
            }
            try {
                const response = await api.get('/auth/me');
                const role = response.data?.user?.role;
                if (role?.toLowerCase() === 'vendor') {
                    if (isMounted) setStatus('authenticated');
                } else if (isMounted) {
                    setStatus('unauthenticated');
                }
            } catch {
                if (isMounted) setStatus('unauthenticated');
            }
        };

        verifyAuthentication();
        return () => {
            isMounted = false;
        };
    }, []);

    if (status === 'checking') {
        return (
            <div className="flex min-h-screen items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-amber-500" />
                    <p className="mt-4 text-sm font-medium text-gray-600">
                        Verifying your session...
                    </p>
                </div>
            </div>
        );
    }

    if (status === 'unauthenticated') {
        return <Navigate to="/vendor/login" replace />;
    }

    return children;
}

// ==========================================
// ARCHITECT DASHBOARD SHELL
// ==========================================

function ArchitectShell() {
    const { pathname } = useLocation();

    const isProfile = pathname.includes('/architect/profile');
    const isDesignDetails = pathname.includes('/architect/design-details');
    const isMyDesigns = pathname.includes('/architect/my-designs');
    const isPublished = pathname.includes('/architect/design-published');
    const isPreview = pathname.includes('/architect/preview-design');
    const isFinishingBoq = pathname.includes('/architect/finishing-boq');
    const isGroundFloorFinishingPart2 = pathname.includes('/architect/ground-floor-finishing-part2');
    const isFirstFloorFinishingPart2 = pathname.includes('/architect/first-floor-finishing-part2');
    const isGroundFloorFinishing = pathname.includes('/architect/ground-floor-finishing');
    const isFirstFloorFinishing = pathname.includes('/architect/first-floor-finishing');
    const isBoq = pathname.includes('/architect/house-construction-boq');
    const isRoofSlab = pathname.includes('/architect/roof-slab-details');
    const isFirstFloor = pathname.includes('/architect/first-floor-dimensions');
    const isGroundFloor = pathname.includes('/architect/ground-floor-dimensions');
    const isAddDesign = pathname.includes('/architect/add-design');

    let pageTitle = 'Dashboard';
    let breadcrumb = '';
    let unreadCount = 0;

    if (isProfile) {
        pageTitle = 'Profile';
        breadcrumb = 'Designs > My Designs > Profile';
        unreadCount = 1;
    } else if (isDesignDetails) {
        pageTitle = 'Design Details';
        breadcrumb = 'Designs > My Designs > Design Details';
        unreadCount = 1;
    } else if (isMyDesigns) {
        pageTitle = 'My Designs';
        breadcrumb = 'Designs > My Designs';
        unreadCount = 1;
    } else if (isPublished) {
        pageTitle = 'Design Published!';
        breadcrumb = 'Designs > Preview & Publish > Design Published';
        unreadCount = 1;
    } else if (isPreview) {
        pageTitle = 'Preview House Design';
        breadcrumb = 'Designs > Preview Design';
        unreadCount = 1;
    } else if (isFinishingBoq) {
        pageTitle = 'Finishing BOQ';
        breadcrumb = 'Designs > Finishing > Finishing BOQ';
        unreadCount = 1;
    } else if (isGroundFloorFinishingPart2) {
        pageTitle = 'Ground Floor Finishing - Part 2';
        breadcrumb = 'Designs > Finishing > Ground Floor > Part 2';
        unreadCount = 1;
    } else if (isFirstFloorFinishingPart2) {
        pageTitle = 'First Floor Finishing - Part 2';
        breadcrumb = 'Designs > Finishing > First Floor > Part 2';
        unreadCount = 1;
    } else if (isGroundFloorFinishing) {
        pageTitle = 'Ground Floor Finishing';
        breadcrumb = 'Designs > Finishing > Ground Floor > Part 1';
        unreadCount = 1;
    } else if (isFirstFloorFinishing) {
        pageTitle = 'First Floor Finishing';
        breadcrumb = 'Designs > Finishing > First Floor > Part 1';
        unreadCount = 1;
    } else if (isBoq) {
        pageTitle = 'House Construction BOQ';
        breadcrumb = 'Designs > Create New Design > House Construction BOQ';
        unreadCount = 1;
    } else if (isRoofSlab) {
        pageTitle = 'Enter Roof / Slab Details';
        breadcrumb = 'Designs > Create New Design > Roof / Slab Details';
        unreadCount = 1;
    } else if (isFirstFloor) {
        pageTitle = 'First Floor Dimensions';
        breadcrumb = 'Designs > Create New Design > Dimensions';
        unreadCount = 1;
    } else if (isGroundFloor) {
        pageTitle = 'Ground Floor Dimensions';
        breadcrumb = 'Designs > Create New Design > Dimensions';
        unreadCount = 1;
    } else if (isAddDesign) {
        pageTitle = 'Add House Design';
        breadcrumb = 'Designs > Create New Design';
        unreadCount = 1;
    }

    return (
        <DashboardLayout
            pageTitle={pageTitle}
            breadcrumb={breadcrumb}
            unreadCount={unreadCount}
            navItems={ARCHITECT_NAV}
            notifications={ARCHITECT_NOTIFICATIONS}
        />
    );
}

// ==========================================
// APPLICATION ROUTES
// ==========================================

export default function AppRoutes() {
    return (
        <Routes>

            {/* PUBLIC HOME PAGE */}
            <Route
                path="/"
                element={<WelcomePage />}
            />

            {/* ARCHITECT AUTHENTICATION */}
            <Route
                path="/architect/login"
                element={<ArchitectLogin />}
            />

            <Route
                path="/architect/register"
                element={<ArchitectRegister />}
            />

            {/* VENDOR AUTHENTICATION */}
            <Route
                path="/vendor/login"
                element={<VendorLogin />}
            />

            <Route
                path="/vendor/register"
                element={<VendorRegister />}
            />

            {/* PROTECTED VENDOR ROUTES */}
            <Route
                path="/vendor"
                element={
                    <VendorProtectedRoute>
                        <VendorLayout />
                    </VendorProtectedRoute>
                }
            >
                <Route
                    index
                    element={<Navigate to="dashboard" replace />}
                />
                <Route
                    path="dashboard"
                    element={<VendorDashboardPage />}
                />
                <Route
                    path="materials"
                    element={<VendorMaterialsPage />}
                />
                <Route
                    path="vehicles"
                    element={<VendorVehiclesPage />}
                />
                <Route
                    path="labor"
                    element={<VendorLaborPage />}
                />
                <Route
                    path="orders"
                    element={<VendorOrdersPage />}
                />
                <Route
                    path="profile"
                    element={<VendorProfilePage />}
                />
            </Route>

            {/* CUSTOMER AUTHENTICATION */}
            <Route
                path="/customer/login"
                element={<CustomerLogin />}
            />

            <Route
                path="/customer/register"
                element={<CustomerRegister />}
            />

            <Route
                path="/customer/forgot-password"
                element={<CustomerForgotPassword />}
            />

            <Route
                path="/customer/reset-password"
                element={<CustomerResetPassword />}
            />

            {/* PROTECTED CUSTOMER ROUTES WITH ONE SHARED LAYOUT */}
            <Route
                path="/customer"
                element={
                    <CustomerProtectedRoute>
                        <CustomerLayout />
                    </CustomerProtectedRoute>
                }
            >
                <Route
                    index
                    element={<Navigate to="dashboard" replace />}
                />

                <Route
                    path="dashboard"
                    element={<CustomerDashboardPage />}
                />

                <Route
                    path="projects/new"
                    element={<CustomerPlotDimensionsPage />}
                />

                <Route
                    path="projects/new/designs"
                    element={<CustomerDimensionDesignsPage />}
                />

                <Route
                    path="designs/:designId"
                    element={<CustomerDesignDetailsPage />}
                />

                <Route
                    path="projects"
                    element={<CustomerProjectsPage />}
                />

                <Route
                    path="projects/:projectId"
                    element={<CustomerProjectDetailsPage />}
                />

                <Route
                    path="projects/:projectId/customize"
                    element={<CustomerFloorCustomizePage key="gf-gray" floorNumber={0} />}
                />

                <Route
                    path="projects/:projectId/customize/ground-floor"
                    element={<CustomerFloorCustomizePage key="gf-gray" floorNumber={0} />}
                />

                <Route
                    path="projects/:projectId/customize/first-floor"
                    element={<CustomerFloorCustomizePage key="ff-gray" floorNumber={1} />}
                />

                <Route
                    path="projects/:projectId/finishing"
                    element={<CustomerFinishingCustomizePage key="gf-fin" floorNumber={0} />}
                />

                <Route
                    path="projects/:projectId/finishing/ground-floor"
                    element={<CustomerFinishingCustomizePage key="gf-fin" floorNumber={0} />}
                />

                <Route
                    path="projects/:projectId/finishing/first-floor"
                    element={<CustomerFinishingCustomizePage key="ff-fin" floorNumber={1} />}
                />

                <Route
                    path="projects/:projectId/material-quality"
                    element={<CustomerMaterialQualityPage />}
                />

                <Route
                    path="projects/:projectId/bill"
                    element={<CustomerBillPage />}
                />

                <Route
                    path="deliveries"
                    element={<CustomerDeliveriesPage />}
                />

                <Route
                    path="profile"
                    element={<CustomerProfilePage />}
                />
            </Route>

            {/* PROTECTED ARCHITECT ROUTES */}
            <Route
                path="/architect"
                element={
                    <ArchitectProtectedRoute>
                        <ArchitectShell />
                    </ArchitectProtectedRoute>
                }
            >
                <Route
                    index
                    element={<Navigate to="dashboard" replace />}
                />

                <Route
                    path="dashboard"
                    element={<ArchitectDashboardPage />}
                />

                <Route
                    path="add-design"
                    element={<AddDesignPage />}
                />

                <Route
                    path="ground-floor-dimensions"
                    element={<GroundFloorDimensionsPage />}
                />

                <Route
                    path="first-floor-dimensions"
                    element={<FirstFloorDimensionsPage />}
                />

                <Route
                    path="roof-slab-details"
                    element={<RoofSlabDetailsPage />}
                />

                <Route
                    path="house-construction-boq"
                    element={<HouseConstructionBoqPage />}
                />

                <Route
                    path="ground-floor-finishing"
                    element={<GroundFloorFinishingPage />}
                />

                <Route
                    path="ground-floor-finishing-part2"
                    element={<GroundFloorFinishingPart2Page />}
                />

                <Route
                    path="first-floor-finishing"
                    element={<FirstFloorFinishingPage />}
                />

                <Route
                    path="first-floor-finishing-part2"
                    element={<FirstFloorFinishingPart2Page />}
                />

                <Route
                    path="finishing-boq"
                    element={<FinishingBoqPage />}
                />

                <Route
                    path="preview-design"
                    element={<PreviewDesignPage />}
                />

                <Route
                    path="design-published"
                    element={<DesignPublishedPage />}
                />

                <Route
                    path="design-details"
                    element={<DesignDetailsPage />}
                />

                <Route
                    path="my-designs"
                    element={<MyDesignsPage />}
                />

                <Route
                    path="profile"
                    element={<ArchitectProfilePage />}
                />
            </Route>

            {/* DEFAULT ROUTE */}
            <Route
                path="*"
                element={<Navigate to="/" replace />}
            />

        </Routes>
    );
}
