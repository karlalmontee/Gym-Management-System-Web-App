export function getRoleRedirectPath(role) {
  switch (role) {
    case 'admin':
      return '/admin/dashboard'
    case 'staff':
      return '/staff/dashboard'
    case 'member':
      return '/member/dashboard'
    case 'manager':
      return '/manager/dashboard'
    case 'superadmin':
      return '/superadmin/dashboard'
    default:
      return '/admin/login'
  }
}

export function getRoleLoginPath(role) {
  switch (role) {
    case 'admin':
      return '/admin/login'
    case 'staff':
      return '/staff/login'
    case 'member':
      return '/member/login'
    case 'manager':
      return '/manager/login'
    case 'superadmin':
      return '/superadmin/login'
    default:
      return '/admin/login'
  }
}
