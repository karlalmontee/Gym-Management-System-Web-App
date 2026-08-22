import staffApi from './staffApi'

// Manager uses the same backend endpoints as staff (middleware: role:staff,manager)
const managerApi = { ...staffApi }

export default managerApi
