const AuthService = require('../services/auth.service');
const ApiResponse = require('../utils/apiResponse');
const asyncWrapper = require('../utils/asyncWrapper');

const register = asyncWrapper(async (req, res) => {
  const result = await AuthService.register(req.body);
  return ApiResponse.created(res, result, 'User registered successfully');
});

const login = asyncWrapper(async (req, res) => {
  const { email, password } = req.body;
  const result = await AuthService.login(email, password);
  return ApiResponse.success(res, result, 'Logged in successfully');
});

const getProfile = asyncWrapper(async (req, res) => {
  const user = await AuthService.getProfile(req.user._id);
  return ApiResponse.success(res, user, 'Profile retrieved successfully');
});

module.exports = {
  register,
  login,
  getProfile
};
