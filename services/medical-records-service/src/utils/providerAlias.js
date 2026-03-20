const aliasProviderId = (entity) => {
  if (entity && typeof entity === 'object' && entity.provider_id == null && entity.doctor_id != null) {
    entity.provider_id = entity.doctor_id;
  }
  return entity;
};

const aliasProviderIdArray = (list) => {
  if (!Array.isArray(list)) return list;
  return list.map((item) => {
    if (item && typeof item === 'object') {
      aliasProviderId(item);
    }
    return item;
  });
};

module.exports = { aliasProviderId, aliasProviderIdArray };
