import { 
  LayoutDashboard, 
  Briefcase, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Building2, 
  Compass, 
  MoreHorizontal, 
  Wrench, 
  ArrowDownLeft, 
  ArrowUpRight, 
  Users, 
  Building, 
  User, 
  Receipt, 
  ClipboardList, 
  KeyRound, 
  FileText, 
  CreditCard, 
  Ticket, 
  Settings, 
  UserCheck, 
  Lock, 
  Sliders, 
  AlertCircle,
  Shield,
  LucideIcon 
} from 'lucide-react';

export interface NavItem {
  id: string;
  title: string;
  href?: string;
  icon: LucideIcon;
  badge?: string;
  requiredPermission?: string;
  children?: NavItem[];
}

export const navigationConfig: NavItem[] = [
  {
    id: 'dashboard',
    title: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
    requiredPermission: 'dashboard.view',
  },
  {
    id: 'management',
    title: 'Management',
    icon: Briefcase,
    children: [
      {
        id: 'management-income',
        title: 'Income',
        href: '/management/income',
        icon: TrendingUp,
        requiredPermission: 'management.income.view',
      },
      {
        id: 'management-expense',
        title: 'Expense',
        href: '/management/expense',
        icon: TrendingDown,
        requiredPermission: 'management.expense.view',
      },
      {
        id: 'management-salary',
        title: 'Salary',
        href: '/management/salary',
        icon: DollarSign,
        requiredPermission: 'management.salary.view',
      },
      {
        id: 'management-office-rent',
        title: 'Office Rent',
        href: '/management/office-rent',
        icon: Building2,
        requiredPermission: 'management.office-rent.view',
      },
      {
        id: 'management-ta-da',
        title: 'TA/DA',
        href: '/management/ta-da',
        icon: Compass,
        requiredPermission: 'management.ta-da.view',
      },
      {
        id: 'management-others',
        title: 'Others',
        href: '/management/others',
        icon: MoreHorizontal,
        requiredPermission: 'management.others.view',
      },
    ],
  },
  {
    id: 'service',
    title: 'Service',
    icon: Wrench,
    children: [
      {
        id: 'service-lab-in',
        title: 'Lab In',
        href: '/service/lab-in',
        icon: ArrowDownLeft,
        requiredPermission: 'service.lab-in.view',
      },
      {
        id: 'service-lab-out',
        title: 'Lab Out',
        href: '/service/lab-out',
        icon: ArrowUpRight,
        requiredPermission: 'service.lab-out.view',
      },
      {
        id: 'service-list',
        title: 'Service List',
        href: '/service/services',
        icon: ClipboardList,
        requiredPermission: 'service.services.view',
      },
    ],
  },
  {
    id: 'customer',
    title: 'Customer',
    icon: Users,
    children: [
      {
        id: 'customer-corporate',
        title: 'Corporate',
        icon: Building,
        children: [
          {
            id: 'customer-corporate-bill',
            title: 'Bill',
            href: '/customer/corporate/bill',
            icon: Receipt,
            requiredPermission: 'customer.corporate.bill.view',
          },
          {
            id: 'customer-corporate-requisition',
            title: 'Requisition',
            href: '/customer/corporate/requisition',
            icon: ClipboardList,
            requiredPermission: 'customer.corporate.requisition.view',
          },
          {
            id: 'customer-corporate-gate-pass',
            title: 'Gate Pass',
            href: '/customer/corporate/gate-pass',
            icon: KeyRound,
            requiredPermission: 'customer.corporate.gate-pass.view',
          },
        ],
      },
      {
        id: 'customer-non-corporate',
        title: 'Non-Corporate',
        icon: User,
        children: [
          {
            id: 'customer-non-corporate-bill',
            title: 'Bill',
            href: '/customer/non-corporate/bill',
            icon: CreditCard,
            requiredPermission: 'customer.non-corporate.bill.view',
          },
          {
            id: 'customer-non-corporate-requisition',
            title: 'Requisition',
            href: '/customer/non-corporate/requisition',
            icon: FileText,
            requiredPermission: 'customer.non-corporate.requisition.view',
          },
          {
            id: 'customer-non-corporate-gate-pass',
            title: 'Gate Pass',
            href: '/customer/non-corporate/gate-pass',
            icon: Ticket,
            requiredPermission: 'customer.non-corporate.gate-pass.view',
          },
        ],
      },
    ],
  },
  {
    id: 'employee-management',
    title: 'Employee Management',
    href: '/employees',
    icon: UserCheck,
    requiredPermission: 'employee.view',
  },
  {
    id: 'settings',
    title: 'Settings',
    icon: Settings,
    children: [
      {
        id: 'settings-profile',
        title: 'Profile',
        href: '/settings/profile',
        icon: UserCheck,
        requiredPermission: 'settings.profile.view',
      },
      {
        id: 'settings-change-password',
        title: 'Change Password',
        href: '/settings/change-password',
        icon: Lock,
        requiredPermission: 'settings.change-password.view',
      },
      {
        id: 'settings-system',
        title: 'System Settings',
        href: '/settings/system',
        icon: Sliders,
        requiredPermission: 'settings.system.view',
      },
      {
        id: 'settings-problem-templates',
        title: 'Problem Templates',
        href: '/settings/problem-templates',
        icon: AlertCircle,
        requiredPermission: 'settings.problem-templates.view',
      },
      {
        id: 'settings-roles',
        title: 'Roles & Permissions',
        href: '/settings/roles',
        icon: Shield,
        requiredPermission: 'settings.roles.view',
      },
    ],
  },
];
