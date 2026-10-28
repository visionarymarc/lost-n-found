// For organization signup page
export interface OrgSignupFormData {
  organizationName: string
  organizationEmail: string
  organizationPhoneNumber: string
  officeRoomLocation: string
  adminFirstName: string
  adminLastName: string
  adminEmail: string
  password: string
  confirmPassword: string
  allowExternalEmail: boolean
  orgEmailDomain: string
}

// For organization signup page
export interface OrgSignupFormValidationResult {
  errors: Partial<Record<keyof OrgSignupFormData, string>>
  isValid: boolean
}

// For user signup page
export interface UserSignupFormData {
  userFirstName: string
  userLastName: string
  userEmail: string
  password: string
  confirmPassword: string
}

// For user signup page
export interface UserSignupFormValidationResult {
  errors: Partial<Record<keyof UserSignupFormData, string>>
  isValid: boolean
}

// For user login page
export interface UserLoginFormData {
  userEmail: string
  password: string
}

// For user login page
export interface UserLoginFormValidationResult {
  errors: Partial<Record<keyof UserLoginFormData, string>>
  isValid: boolean
}

export const validateOrgName = (name: string): string => {
  if (!name) return 'Name is required'

  return ''
}

export const validateOfficeRoom = (location: string): string => {
  if (!location) return 'Room location is required'

  return ''
}

export const validatePhoneNumber = (number: string): string => {
  if (!number) return 'Phone number is required'

  const digits = number.replace(/\D/g, '')

  if (digits.length < 10) return 'Phone number must be at least 10 digits'

  if (digits.length > 10) return 'Phone number cannot exceed 10 digits'

  return ''
}

export const validatePersonName = (name: string): string => {
  if (!name) return 'Name is required'

  const nameRegex = /^[A-Za-z]+(?:[-'][A-Za-z]+)*$/

  if (!nameRegex.test(name))
    return 'Name must not contain numbers or special characters at the beginning or end of name'

  return ''
}

export const validateEmail = (
  email: string,
  allowExternalEmail?: boolean,
  orgEmailDomain?: string,
): string => {
  if (!email) return 'Email is required'

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

  if (!emailRegex.test(email)) return 'Please enter a valid email address'

  if (
    orgEmailDomain !== undefined &&
    allowExternalEmail !== undefined &&
    !allowExternalEmail
  ) {
    if (email.split('@').pop() !== orgEmailDomain)
      return 'Email does not match organization email domain'
  }

  return ''
}

export const validatePassword = (
  password: string,
  onLoginPage?: boolean,
): string => {
  if (!password) return 'Password is required.'

  if (onLoginPage !== undefined) return ''

  const passwordRegex =
    /^(?=.*[A-Z])(?=.*[a-z])(?=.*[\\/_\-=!@#~$+%^&*(),;[\]'.?":{}|<>]).*$/

  if (!passwordRegex.test(password))
    return 'Password must contain at least one special character, one upper case letter, and one lower case letter'

  if (password.length < 6) return 'Password must be at least 6 characters.'

  return ''
}

export const validateConfirmPassword = (
  password: string,
  confirmPassword: string,
): string => {
  if (!confirmPassword) return 'Please confirm your password'

  if (password !== confirmPassword) {
    return 'Passwords do not match'
  }

  return ''
}

// Function that calls validation functions (org signup page)
export const validateOrgSignupForm = (
  values: OrgSignupFormData,
): OrgSignupFormValidationResult => {
  const errors: Partial<Record<keyof OrgSignupFormData, string>> = {}

  const orgNameError = validateOrgName(values.organizationName)
  const orgEmailError = validateEmail(values.organizationEmail)
  const orgPhoneNumberError = validatePhoneNumber(
    values.organizationPhoneNumber,
  )
  const officeRoomError = validateOfficeRoom(values.officeRoomLocation)
  const adminFirstNameError = validatePersonName(values.adminFirstName)
  const adminLastNameError = validatePersonName(values.adminLastName)
  const adminEmailError = validateEmail(
    values.adminEmail,
    values.allowExternalEmail,
    values.orgEmailDomain,
  )
  const passwordError = validatePassword(values.password)
  const confirmPasswordError = validateConfirmPassword(
    values.password,
    values.confirmPassword,
  )

  if (orgNameError) errors.organizationName = orgNameError
  if (orgEmailError) errors.organizationEmail = orgEmailError
  if (orgPhoneNumberError) errors.organizationPhoneNumber = orgPhoneNumberError
  if (officeRoomError) errors.officeRoomLocation = officeRoomError
  if (adminFirstNameError) errors.adminFirstName = adminFirstNameError
  if (adminLastNameError) errors.adminLastName = adminLastNameError
  if (adminEmailError) errors.adminEmail = adminEmailError
  if (passwordError) errors.password = passwordError
  if (confirmPasswordError) errors.confirmPassword = confirmPasswordError

  return {
    errors,
    isValid: Object.keys(errors).length === 0,
  }
}

// Function that calls validation functions (user signup page)
export const validateUserSignupForm = (
  values: UserSignupFormData,
): UserSignupFormValidationResult => {
  const errors: Partial<Record<keyof UserSignupFormData, string>> = {}

  const userFirstNameError = validatePersonName(values.userFirstName)
  const userLastNameError = validatePersonName(values.userLastName)
  const userEmailError = validateEmail(values.userEmail)
  const passwordError = validatePassword(values.password)
  const confirmPasswordError = validateConfirmPassword(
    values.password,
    values.confirmPassword,
  )

  if (userFirstNameError) errors.userFirstName = userFirstNameError
  if (userLastNameError) errors.userLastName = userLastNameError
  if (userEmailError) errors.userEmail = userEmailError
  if (passwordError) errors.password = passwordError
  if (confirmPasswordError) errors.confirmPassword = confirmPasswordError

  return {
    errors,
    isValid: Object.keys(errors).length === 0,
  }
}

// Function that calls validation functions (login page)
export const validateUserLoginForm = (
  values: UserLoginFormData,
): UserLoginFormValidationResult => {
  const errors: Partial<Record<keyof UserLoginFormData, string>> = {}

  const userEmailError = validateEmail(values.userEmail)
  const passwordError = validatePassword(values.password, true)

  if (userEmailError) errors.userEmail = userEmailError
  if (passwordError) errors.password = passwordError

  return {
    errors,
    isValid: Object.keys(errors).length === 0,
  }
}
