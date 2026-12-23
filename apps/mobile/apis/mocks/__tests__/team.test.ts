import routes from '../handlers/team';
import { createRouter } from '../router';

const resolve = createRouter(routes);

const call = async (
  method: string,
  url: string,
  extra: { params?: object; body?: unknown } = {}
): Promise<any> => {
  const { route, request } = resolve({ url, method, ...extra });
  if (!route) throw new Error(`no route ${method} ${url}`);
  return route.handler(request);
};

describe('team mocks', () => {
  it('lists members and roles', async () => {
    const members = await call('GET', '/team/members');
    expect(members.length).toBeGreaterThanOrEqual(6);
    expect(members.find((m: { isMe: boolean }) => m.isMe).id).toBe('mem-1');
    const roles = await call('GET', '/team/roles');
    expect(roles.find((r: { id: string }) => r.id === 'role-1').membersCount).toBe(1);
    expect((await call('GET', '/team/roles/role-2')).name).toBe('مدير فرع');
  });

  it('applies member and role mutations', async () => {
    const role = await call('POST', '/team/roles', {
      body: { name: 'تسويق', description: null, permissions: ['offers'] },
    });
    expect(
      (
        await call('PATCH', `/team/roles/${role.id}`, {
          body: { name: 'التسويق', description: 'العروض', permissions: ['offers'] },
        })
      ).name
    ).toBe('التسويق');
    const member = await call('POST', '/team/members', {
      body: {
        fullName: 'أمل فوزي',
        email: 'amal@clinica.test',
        role: 'STAFF',
        clinicRoleId: role.id,
        allBranches: true,
        branchIds: [],
      },
    });
    expect(member).toMatchObject({ clinicRoleName: 'التسويق', hasLoggedIn: false, isMe: false });
    await expect(call('DELETE', `/team/roles/${role.id}`)).rejects.toMatchObject({ status: 400 });
    expect(
      (await call('PATCH', `/team/members/${member.id}`, { body: { role: 'ADMIN' } })).clinicRoleId
    ).toBeNull();
    expect((await call('POST', `/team/members/${member.id}/resend-invite`)).success).toBe(true);
    expect((await call('DELETE', `/team/members/${member.id}`)).success).toBe(true);
    expect((await call('DELETE', `/team/roles/${role.id}`)).success).toBe(true);
  });
});
