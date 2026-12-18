import userRepository from '../repositories/user.Repository';

export const findByEmail = async (email: string) => {
  return userRepository.findUserByEmail(email);
};

export const getById = async (id: string) => {
  return userRepository.getUserById(id);
};

export const create = async (data: {
  name: string;
  email: string;
  passwordHash: string;
}) => {
  return userRepository.createUser(data);
};
