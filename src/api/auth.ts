import request from '@/utils/http'

/**
 * 登录
 * @param params 登录参数
 * @returns 登录响应
 */
export function fetchLogin(params: Api.Auth.LoginParams) {
  return request.post<Api.Auth.LoginResponse>({
    url: '/api/auth/login',
    params
    // showSuccessMessage: true // 显示成功消息
    // showErrorMessage: false // 不显示错误消息
  })
}

/**
 * 获取用户信息
 * @returns 用户信息
 */
export function fetchGetUserInfo() {
  return request.get<Api.Auth.UserInfo>({
    url: '/api/prometheus/user/info'
  })
}

/**
 * 更新个人资料
 * @param data 个人资料数据
 * @returns 更新后的用户信息
 */
export function updateUserProfile(data: Record<string, any>) {
  return request.put<Api.Auth.UserInfo>({
    url: '/api/prometheus/user/profile',
    params: data
  })
}

/**
 * 修改密码
 * @param data 密码数据
 */
export function changePassword(data: { currentPassword: string; newPassword: string; confirmPassword: string }) {
  return request.put({
    url: '/api/prometheus/user/password',
    params: data
  })
}
