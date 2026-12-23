// src/lib/roblox.ts
// runs at build time, browsers can't call roblox's api directly (no cors)

const USER_ID = 129332660;

// a failed request fails the build on purpose, so the last good deploy stays up
async function get(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Roblox API returned ${res.status} for ${url}`);
  return res.json();
}

async function thumbnails(path: string): Promise<Map<number, string>> {
  const { data } = await get(`https://thumbnails.roblox.com/v1/${path}&format=Png`);
  return new Map(data.map((t: { targetId: number; state: string; imageUrl: string }) => {
    if (t.state !== 'Completed') throw new Error(`Roblox thumbnail ${t.targetId} is ${t.state}, try building again`);
    return [t.targetId, t.imageUrl];
  }));
}

export const getGameIcons = (universeIds: number[]) =>
  thumbnails(`games/icons?universeIds=${universeIds.join()}&size=150x150`);

export async function getProfile() {
  const [user, friends, followers, primary, avatar, icon] = await Promise.all([
    get(`https://users.roblox.com/v1/users/${USER_ID}`),
    get(`https://friends.roblox.com/v1/users/${USER_ID}/friends/count`),
    get(`https://friends.roblox.com/v1/users/${USER_ID}/followers/count`),
    get(`https://groups.roblox.com/v1/users/${USER_ID}/groups/primary/role`),
    thumbnails(`users/avatar?userIds=${USER_ID}&size=420x420`),
    thumbnails(`users/avatar-headshot?userIds=${USER_ID}&size=150x150`),
  ]);
  return {
    url: `https://www.roblox.com/users/${USER_ID}/profile`,
    displayName: user.displayName as string,
    username: user.name as string,
    joined: new Date(user.created).toLocaleDateString('en-US', { timeZone: 'UTC' }),
    friends: friends.count.toLocaleString('en-US') as string,
    followers: followers.count.toLocaleString('en-US') as string,
    // null when no primary group is set
    group: primary && { name: primary.group.name as string, role: primary.role.name as string },
    avatar: avatar.get(USER_ID)!,
    icon: icon.get(USER_ID)!,
  };
}
