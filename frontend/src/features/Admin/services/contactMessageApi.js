import api from '../../../lib/axios';

const getBasePath = (scope) => scope === 'platform'
  ? '/api/platform-admin/messages'
  : scope === 'provider'
    ? '/api/provider/messages'
    : '/api/admin/messages';

export const getContactMessages = (scope, params) =>
  api.get(getBasePath(scope), { params });

export const getContactMessage = (scope, messageId) =>
  api.get(`${getBasePath(scope)}/${messageId}`);

export const updateContactMessageStatus = (scope, messageId, status) =>
  api.patch(`${getBasePath(scope)}/${messageId}/status`, { status });

export const replyToContactMessage = (scope, messageId, message) =>
  api.post(`${getBasePath(scope)}/${messageId}/reply`, { message });

export const deleteContactMessage = (scope, messageId) =>
  api.delete(`${getBasePath(scope)}/${messageId}`);
