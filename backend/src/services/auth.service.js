const User = require('../models/User.model');
const Settings = require('../models/Settings.model');
const ApiError = require('../utils/apiError');
const { generateToken } = require('../utils/jwt');

class AuthService {
  static async register(userData) {
    const existingUser = await User.findOne({ email: userData.email });
    if (existingUser) {
      throw ApiError.conflict('User with this email already exists');
    }

    const user = await User.create(userData);

    // Initialize default settings for user
    await Settings.create({
      userId: user._id,
      userName: user.name
    });

    const token = generateToken(user._id);
    const userObject = user.toObject();
    delete userObject.password;

    return { user: userObject, token };
  }

  static async login(email, password) {
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      throw ApiError.unauthorized('Invalid email or password');
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      throw ApiError.unauthorized('Invalid email or password');
    }

    const token = generateToken(user._id);
    const userObject = user.toObject();
    delete userObject.password;

    return { user: userObject, token };
  }

  static async getProfile(userId) {
    const user = await User.findById(userId);
    if (!user) {
      throw ApiError.notFound('User not found');
    }
    return user;
  }
}

module.exports = AuthService;
