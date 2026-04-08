db.users.find({role:'hospital'}).forEach(function(u){ print(u._id, u.email, u.role); });
print('---providers---');
db.providers.find({type:'hospital'}).forEach(function(p){ print(p._id, p.email, p.name); });
