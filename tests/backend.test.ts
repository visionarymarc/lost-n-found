import { after, before, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  where,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore'
import {
  createLostFoundService,
  type ItemInput,
} from '../lostnfound-website/src/services/lostFound.ts'

let env: RulesTestEnvironment

const input: ItemInput = {
  type: 'found',
  title: 'Blue backpack',
  description: 'Found near the library entrance.',
  category: 'bags',
  location: 'Library',
  occurredAt: new Date('2026-01-01'),
}

const db = (uid: string) =>
  env.authenticatedContext(uid).firestore() as unknown as Firestore

const service = (uid: string) =>
  createLostFoundService(db(uid), uid)

const report = (
  database: Firestore,
  itemId: string,
  org = 'campus'
) =>
  doc(
    database,
    'organizations',
    org,
    'items',
    itemId
  )

const claim = (
  database: Firestore,
  itemId: string,
  uid = 'bob'
) =>
  doc(
    report(database, itemId),
    'claims',
    uid
  )

const data = (extra = {}) => ({
  ...input,
  occurredAt: Timestamp.fromDate(input.occurredAt),
  createdBy: 'alice',
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  status: 'open',
  acceptedClaimId: null,
  ...extra,
})

before(async () => {
  if (!process.env.FIRESTORE_EMULATOR_HOST) {
    throw new Error(
      'Tests require the local Firestore emulator.'
    )
  }

  env = await initializeTestEnvironment({
    projectId: 'demo-lost-n-found',
    firestore: {
      rules: readFileSync(
        'firestore.rules',
        'utf8'
      ),
    },
  })
})

beforeEach(async () => {
  await env.clearFirestore()

  await env.withSecurityRulesDisabled(
    async context => {
      const database =
        context.firestore() as unknown as Firestore

      for (const org of [
        'campus',
        'other-campus',
      ]) {
        await setDoc(
          doc(
            database,
            'organizations',
            org
          ),
          {
            organization_name: org,
            organization_email:
              `${org}@example.test`,
            org_phone_number:
              '555-555-0100',
            org_room_number:
              'Student Services Center',
            allow_external_email: true,
          }
        )
      }

      for (const uid of [
        'alice',
        'bob',
        'carol',
      ]) {
        await setDoc(
          doc(
            database,
            'organizations/campus/organization_members',
            uid
          ),
          {
            user_id: uid,
            role: 'USER',
            active: true,
          }
        )
      }

      await setDoc(
        doc(
          database,
          'organizations/other-campus/organization_members/outsider'
        ),
        {
          user_id: 'outsider',
          role: 'USER',
          active: true,
        }
      )
    }
  )
})

after(async () => {
  await env?.cleanup()
})

test(
  'organization members can create and read lost and found reports',
  async () => {
    for (
      const type of [
        'lost',
        'found',
      ] as const
    ) {
      const itemId =
        await service('alice').createItem(
          'campus',
          {
            ...input,
            type,
          }
        )

      const item =
        await service('bob').getItem(
          'campus',
          itemId
        )

      assert.equal(
        item?.type,
        type
      )

      assert.equal(
        item?.createdBy,
        'alice'
      )

      assert.equal(
        item?.status,
        'open'
      )

      assert.ok(
        item?.createdAt instanceof Timestamp
      )
    }

    assert.equal(
      (
        await service(
          'alice'
        ).getOrganization('campus')
      )?.id,
      'campus'
    )
  }
)

test(
  'unauthenticated users and other organizations cannot read or write reports',
  async () => {
    const itemId =
      await service('alice').createItem(
        'campus',
        input
      )

    const anonymous =
      env
        .unauthenticatedContext()
        .firestore() as unknown as Firestore

    await assertFails(
      getDoc(
        report(
          anonymous,
          itemId
        )
      )
    )

    await assertFails(
      setDoc(
        report(
          anonymous,
          'anonymous'
        ),
        data()
      )
    )

    await assertFails(
      service('outsider').getItem(
        'campus',
        itemId
      )
    )

    await assertFails(
      service('outsider').listItems(
        'campus'
      )
    )

    await assertFails(
      service('outsider').createItem(
        'campus',
        input
      )
    )

    await assertFails(
      service('alice').getOrganization(
        'other-campus'
      )
    )
  }
)

test(
  'clients cannot create organizations, self-enroll, or modify membership',
  async () => {
    await assertFails(
      setDoc(
        doc(
          db('alice'),
          'organizations/new'
        ),
        {
          name: 'New',
        }
      )
    )

    await assertFails(
      setDoc(
        doc(
          db('alice'),
          'organizations/other-campus/organization_members/alice'
        ),
        {
          user_id: 'alice',
          role: 'admin',
          active: true,
        }
      )
    )

    await assertFails(
      updateDoc(
        doc(
          db('alice'),
          'organizations/campus/organization_members/alice'
        ),
        {
          role: 'admin',
        }
      )
    )

    await assertFails(
      getDocs(
        collection(
          db('alice'),
          'organizations/campus/organization_members'
        )
      )
    )
  }
)

test(
  'server rules reject forged identities, fields, dates, statuses, and invalid content',
  async () => {
    const invalid = [
      { createdBy: 'bob' },
      { type: 'sale' },
      { title: '' },
      { title: '   ' },
      { title: 'x'.repeat(121) },
      {
        description:
          'x'.repeat(2001),
      },
      { category: 'invalid' },
      { location: 123 },
      {
        occurredAt:
          'yesterday',
      },
      {
        occurredAt:
          Timestamp.fromMillis(
            Date.now() + 86400000
          ),
      },
      {
        createdAt:
          Timestamp.fromMillis(0),
      },
      {
        updatedAt:
          Timestamp.fromMillis(0),
      },
      { status: 'resolved' },
      {
        acceptedClaimId:
          'bob',
      },
      { price: 100 },
    ]

    for (
      const [
        index,
        change,
      ] of invalid.entries()
    ) {
      await assertFails(
        setDoc(
          report(
            db('alice'),
            `invalid-${index}`
          ),
          data(change)
        )
      )
    }

    const missing = data()

    delete (
      missing as Partial<
        typeof missing
      >
    ).description

    await assertFails(
      setDoc(
        report(
          db('alice'),
          'missing'
        ),
        missing
      )
    )
  }
)

test(
  'multiline descriptions are accepted and client text is trimmed',
  async () => {
    const itemId =
      await service('alice').createItem(
        'campus',
        {
          ...input,
          title:
            '  Backpack  ',
          description:
            'Blue backpack.\nFound by the stairs.',
        }
      )

    assert.equal(
      (
        await service(
          'alice'
        ).getItem(
          'campus',
          itemId
        )
      )?.title,
      'Backpack'
    )
  }
)

test(
  'only the author can edit or archive an open report; identity and type are immutable',
  async () => {
    const itemId =
      await service('alice').createItem(
        'campus',
        input
      )

    await assertFails(
      service('bob').updateItem(
        'campus',
        itemId,
        input
      )
    )

    await assertFails(
      service('bob').archiveItem(
        'campus',
        itemId
      )
    )

    await service(
      'alice'
    ).updateItem(
      'campus',
      itemId,
      {
        ...input,
        title:
          'Updated title',
      }
    )

    assert.equal(
      (
        await service(
          'bob'
        ).getItem(
          'campus',
          itemId
        )
      )?.title,
      'Updated title'
    )

    for (const change of [
      { type: 'lost' },
      { createdBy: 'bob' },
      {
        createdAt:
          Timestamp.fromMillis(0),
      },
    ]) {
      await assertFails(
        updateDoc(
          report(
            db('alice'),
            itemId
          ),
          {
            ...change,
            updatedAt:
              serverTimestamp(),
          }
        )
      )
    }

    await service(
      'alice'
    ).archiveItem(
      'campus',
      itemId
    )

    await assertFails(
      service('alice').updateItem(
        'campus',
        itemId,
        input
      )
    )

    await assertFails(
      service('bob').submitClaim(
        'campus',
        itemId,
        'Mine'
      )
    )

    await assertFails(
      deleteDoc(
        report(
          db('alice'),
          itemId
        )
      )
    )
  }
)

test(
  'listing filters and pagination return only matching reports without duplicates',
  async () => {
    const owner =
      service('alice')

    await owner.createItem(
      'campus',
      {
        ...input,
        type: 'lost',
      }
    )

    const first =
      await owner.createItem(
        'campus',
        input
      )

    const second =
      await owner.createItem(
        'campus',
        input
      )

    const archived =
      await owner.createItem(
        'campus',
        input
      )

    await owner.archiveItem(
      'campus',
      archived
    )

    const page1 =
      await owner.listItems(
        'campus',
        {
          type: 'found',
          status: 'open',
          pageSize: 1,
        }
      )

    const page2 =
      await owner.listItems(
        'campus',
        {
          type: 'found',
          status: 'open',
          pageSize: 1,
          cursor:
            page1.cursor,
        }
      )

    const page3 =
      await owner.listItems(
        'campus',
        {
          type: 'found',
          status: 'open',
          pageSize: 1,
          cursor:
            page2.cursor,
        }
      )

    assert.deepEqual(
      new Set(
        [
          ...page1.items,
          ...page2.items,
        ].map(
          item => item.id
        )
      ),
      new Set([
        first,
        second,
      ])
    )

    assert.equal(
      page3.items.length,
      0
    )

    assert.equal(
      page3.cursor,
      undefined
    )
  }
)

test(
  'client rejects invalid dates, paths, page sizes, and empty claims',
  async () => {
    await assert.rejects(
      service('alice').createItem(
        'campus',
        {
          ...input,
          occurredAt:
            new Date('invalid'),
        }
      )
    )

    await assert.rejects(
      service('alice').createItem(
        'bad/path',
        input
      )
    )

    await assert.rejects(
      service('alice').listItems(
        'campus',
        {
          pageSize: 101,
        }
      )
    )

    await assert.rejects(
      service('alice').listItems(
        'campus',
        {
          pageSize: 1.5,
        }
      )
    )

    await assert.rejects(
      service('bob').submitClaim(
        'campus',
        'item',
        '  '
      )
    )
  }
)

test(
  'claim evidence is private to the claimant and report author',
  async () => {
    const itemId =
      await service('alice').createItem(
        'campus',
        input
      )

    await service(
      'bob'
    ).submitClaim(
      'campus',
      itemId,
      'There is a red notebook inside.'
    )

    assert.equal(
      (
        await service(
          'bob'
        ).getMyClaim(
          'campus',
          itemId
        )
      )?.status,
      'pending'
    )

    assert.equal(
      (
        await service(
          'alice'
        ).listClaims(
          'campus',
          itemId
        )
      ).length,
      1
    )

    await assertFails(
      getDoc(
        claim(
          db('carol'),
          itemId
        )
      )
    )

    await assertFails(
      service('carol').listClaims(
        'campus',
        itemId
      )
    )

    await assertFails(
      service('bob').listClaims(
        'campus',
        itemId
      )
    )

    await assertFails(
      getDoc(
        claim(
          db('outsider'),
          itemId
        )
      )
    )
  }
)

test(
  'self-claims, forged claims, duplicate claims, and claims on missing reports are denied',
  async () => {
    const itemId =
      await service('alice').createItem(
        'campus',
        input
      )

    await assertFails(
      service('alice').submitClaim(
        'campus',
        itemId,
        'Mine'
      )
    )

    await assertFails(
      service('bob').submitClaim(
        'campus',
        'missing',
        'Mine'
      )
    )

    await assertFails(
      setDoc(
        claim(
          db('carol'),
          itemId
        ),
        {
          message: 'Forged',
          status: 'pending',
          createdAt:
            serverTimestamp(),
          updatedAt:
            serverTimestamp(),
        }
      )
    )

    await service(
      'bob'
    ).submitClaim(
      'campus',
      itemId,
      'Mine'
    )

    await assertFails(
      service('bob').submitClaim(
        'campus',
        itemId,
        'Replacement'
      )
    )

    await assertFails(
      updateDoc(
        claim(
          db('bob'),
          itemId
        ),
        {
          message: 'Changed',
          updatedAt:
            serverTimestamp(),
        }
      )
    )
  }
)

test(
  'claimants can withdraw and authors can reject, but neither can reverse the decision',
  async () => {
    const itemId =
      await service('alice').createItem(
        'campus',
        input
      )

    await service(
      'bob'
    ).submitClaim(
      'campus',
      itemId,
      'Mine'
    )

    await service(
      'carol'
    ).submitClaim(
      'campus',
      itemId,
      'Mine'
    )

    await assertFails(
      service('carol').rejectClaim(
        'campus',
        itemId,
        'bob'
      )
    )

    await service(
      'bob'
    ).withdrawClaim(
      'campus',
      itemId
    )

    await service(
      'alice'
    ).rejectClaim(
      'campus',
      itemId,
      'carol'
    )

    assert.equal(
      (
        await service(
          'bob'
        ).getMyClaim(
          'campus',
          itemId
        )
      )?.status,
      'withdrawn'
    )

    assert.equal(
      (
        await service(
          'carol'
        ).getMyClaim(
          'campus',
          itemId
        )
      )?.status,
      'rejected'
    )

    await assert.rejects(
      service('alice').acceptClaim(
        'campus',
        itemId,
        'bob'
      )
    )

    await assertFails(
      service('carol').submitClaim(
        'campus',
        itemId,
        'Retry'
      )
    )
  }
)

test(
  'acceptance atomically resolves the report and locks subsequent edits',
  async () => {
    const itemId =
      await service('alice').createItem(
        'campus',
        input
      )

    await service(
      'bob'
    ).submitClaim(
      'campus',
      itemId,
      'Mine'
    )

    await service(
      'alice'
    ).acceptClaim(
      'campus',
      itemId,
      'bob'
    )

    const item =
      await service('alice').getItem(
        'campus',
        itemId
      )

    assert.equal(
      item?.status,
      'resolved'
    )

    assert.equal(
      item?.acceptedClaimId,
      'bob'
    )

    assert.equal(
      (
        await service(
          'bob'
        ).getMyClaim(
          'campus',
          itemId
        )
      )?.status,
      'accepted'
    )

    await assertFails(
      service('alice').archiveItem(
        'campus',
        itemId
      )
    )

    await assertFails(
      service('alice').updateItem(
        'campus',
        itemId,
        input
      )
    )

    await assertFails(
      service('bob').withdrawClaim(
        'campus',
        itemId
      )
    )
  }
)

test(
  'rules reject partial approval writes and attempts by a claimant to resolve an item',
  async () => {
    const itemId =
      await service('alice').createItem(
        'campus',
        input
      )

    await service(
      'bob'
    ).submitClaim(
      'campus',
      itemId,
      'Mine'
    )

    await assertFails(
      updateDoc(
        claim(
          db('alice'),
          itemId
        ),
        {
          status: 'accepted',
          updatedAt:
            serverTimestamp(),
        }
      )
    )

    await assertFails(
      updateDoc(
        report(
          db('alice'),
          itemId
        ),
        {
          status: 'resolved',
          acceptedClaimId:
            'bob',
          updatedAt:
            serverTimestamp(),
        }
      )
    )

    const database =
      db('bob')

    const batch =
      writeBatch(database)

    batch.update(
      report(
        database,
        itemId
      ),
      {
        status: 'resolved',
        acceptedClaimId:
          'bob',
        updatedAt:
          serverTimestamp(),
      }
    )

    batch.update(
      claim(
        database,
        itemId
      ),
      {
        status: 'accepted',
        updatedAt:
          serverTimestamp(),
      }
    )

    await assertFails(
      batch.commit()
    )
  }
)

test(
  'concurrent approvals result in exactly one accepted claim',
  async () => {
    const itemId =
      await service('alice').createItem(
        'campus',
        input
      )

    await service(
      'bob'
    ).submitClaim(
      'campus',
      itemId,
      'Mine'
    )

    await service(
      'carol'
    ).submitClaim(
      'campus',
      itemId,
      'Mine'
    )

    const results =
      await Promise.allSettled([
        service(
          'alice'
        ).acceptClaim(
          'campus',
          itemId,
          'bob'
        ),

        service(
          'alice'
        ).acceptClaim(
          'campus',
          itemId,
          'carol'
        ),
      ])

    assert.equal(
      results.filter(
        result =>
          result.status ===
          'fulfilled'
      ).length,
      1
    )

    const claims =
      await service(
        'alice'
      ).listClaims(
        'campus',
        itemId
      )

    const accepted =
      claims.filter(
        current =>
          current.status ===
          'accepted'
      )

    assert.equal(
      accepted.length,
      1
    )

    assert.equal(
      (
        await service(
          'alice'
        ).getItem(
          'campus',
          itemId
        )
      )?.acceptedClaimId,
      accepted[0].id
    )
  }
)

test(
  'revoking membership immediately blocks further report and claim access',
  async () => {
    const itemId =
      await service('alice').createItem(
        'campus',
        input
      )

    await service(
      'bob'
    ).submitClaim(
      'campus',
      itemId,
      'Mine'
    )

    await env.withSecurityRulesDisabled(
      async context => {
        await deleteDoc(
          doc(
            context.firestore() as unknown as Firestore,
            'organizations/campus/organization_members/bob'
          )
        )
      }
    )

    await assertFails(
      service('bob').getItem(
        'campus',
        itemId
      )
    )

    await assertFails(
      service('bob').getMyClaim(
        'campus',
        itemId
      )
    )

    await assertFails(
      service('bob').withdrawClaim(
        'campus',
        itemId
      )
    )
  }
)

test(
  'unauthenticated users and other organizations cannot read or write reports',
  async () => {
    const itemId =
      await service('alice').createItem(
        'campus',
        input
      )

    const anonymous =
      env
        .unauthenticatedContext()
        .firestore() as unknown as Firestore

    await assertFails(
      getDoc(
        report(
          anonymous,
          itemId
        )
      )
    )

    await assertFails(
      setDoc(
        report(
          anonymous,
          'anonymous'
        ),
        data()
      )
    )

    await assertFails(
      service('outsider').getItem(
        'campus',
        itemId
      )
    )

    await assertFails(
      service('outsider').listItems(
        'campus'
      )
    )

    await assertFails(
      service('outsider').createItem(
        'campus',
        input
      )
    )

    await assertFails(
      service('alice').getOrganization(
        'other-campus'
      )
    )
  }
)

test(
  'clients cannot create organizations, self-enroll, or modify membership',
  async () => {
    await assertFails(
      setDoc(
        doc(
          db('alice'),
          'organizations/new'
        ),
        {
          name: 'New',
        }
      )
    )

    await assertFails(
      setDoc(
        doc(
          db('alice'),
          'organizations/other-campus/organization_members/alice'
        ),
        {
          user_id: 'alice',
          role: 'admin',
          active: true,
        }
      )
    )

    await assertFails(
      updateDoc(
        doc(
          db('alice'),
          'organizations/campus/organization_members/alice'
        ),
        {
          role: 'admin',
        }
      )
    )

    await assertFails(
      getDocs(
        collection(
          db('alice'),
          'organizations/campus/organization_members'
        )
      )
    )
  }
)

test(
  'server rules reject forged identities, fields, dates, statuses, and invalid content',
  async () => {
    const invalid = [
      { createdBy: 'bob' },
      { type: 'sale' },
      { title: '' },
      { title: '   ' },
      { title: 'x'.repeat(121) },
      {
        description:
          'x'.repeat(2001),
      },
      { category: 'invalid' },
      { location: 123 },
      {
        occurredAt:
          'yesterday',
      },
      {
        occurredAt:
          Timestamp.fromMillis(
            Date.now() + 86400000
          ),
      },
      {
        createdAt:
          Timestamp.fromMillis(0),
      },
      {
        updatedAt:
          Timestamp.fromMillis(0),
      },
      { status: 'resolved' },
      {
        acceptedClaimId:
          'bob',
      },
      { price: 100 },
    ]

    for (
      const [
        index,
        change,
      ] of invalid.entries()
    ) {
      await assertFails(
        setDoc(
          report(
            db('alice'),
            `invalid-${index}`
          ),
          data(change)
        )
      )
    }

    const missing = data()

    delete (
      missing as Partial<
        typeof missing
      >
    ).description

    await assertFails(
      setDoc(
        report(
          db('alice'),
          'missing'
        ),
        missing
      )
    )
  }
)

test(
  'multiline descriptions are accepted and client text is trimmed',
  async () => {
    const itemId =
      await service('alice').createItem(
        'campus',
        {
          ...input,
          title:
            '  Backpack  ',
          description:
            'Blue backpack.\nFound by the stairs.',
        }
      )

    assert.equal(
      (
        await service(
          'alice'
        ).getItem(
          'campus',
          itemId
        )
      )?.title,
      'Backpack'
    )
  }
)

test(
  'only the author can edit or archive an open report; identity and type are immutable',
  async () => {
    const itemId =
      await service('alice').createItem(
        'campus',
        input
      )

    await assertFails(
      service('bob').updateItem(
        'campus',
        itemId,
        input
      )
    )

    await assertFails(
      service('bob').archiveItem(
        'campus',
        itemId
      )
    )

    await service(
      'alice'
    ).updateItem(
      'campus',
      itemId,
      {
        ...input,
        title:
          'Updated title',
      }
    )

    assert.equal(
      (
        await service(
          'bob'
        ).getItem(
          'campus',
          itemId
        )
      )?.title,
      'Updated title'
    )

    for (const change of [
      { type: 'lost' },
      { createdBy: 'bob' },
      {
        createdAt:
          Timestamp.fromMillis(0),
      },
    ]) {
      await assertFails(
        updateDoc(
          report(
            db('alice'),
            itemId
          ),
          {
            ...change,
            updatedAt:
              serverTimestamp(),
          }
        )
      )
    }

    await service(
      'alice'
    ).archiveItem(
      'campus',
      itemId
    )

    await assertFails(
      service('alice').updateItem(
        'campus',
        itemId,
        input
      )
    )

    await assertFails(
      service('bob').submitClaim(
        'campus',
        itemId,
        'Mine'
      )
    )

    await assertFails(
      deleteDoc(
        report(
          db('alice'),
          itemId
        )
      )
    )
  }
)

test(
  'listing filters and pagination return only matching reports without duplicates',
  async () => {
    const owner =
      service('alice')

    await owner.createItem(
      'campus',
      {
        ...input,
        type: 'lost',
      }
    )

    const first =
      await owner.createItem(
        'campus',
        input
      )

    const second =
      await owner.createItem(
        'campus',
        input
      )

    const archived =
      await owner.createItem(
        'campus',
        input
      )

    await owner.archiveItem(
      'campus',
      archived
    )

    const page1 =
      await owner.listItems(
        'campus',
        {
          type: 'found',
          status: 'open',
          pageSize: 1,
        }
      )

    const page2 =
      await owner.listItems(
        'campus',
        {
          type: 'found',
          status: 'open',
          pageSize: 1,
          cursor:
            page1.cursor,
        }
      )

    const page3 =
      await owner.listItems(
        'campus',
        {
          type: 'found',
          status: 'open',
          pageSize: 1,
          cursor:
            page2.cursor,
        }
      )

    assert.deepEqual(
      new Set(
        [
          ...page1.items,
          ...page2.items,
        ].map(
          item => item.id
        )
      ),
      new Set([
        first,
        second,
      ])
    )

    assert.equal(
      page3.items.length,
      0
    )

    assert.equal(
      page3.cursor,
      undefined
    )
  }
)

test(
  'client rejects invalid dates, paths, page sizes, and empty claims',
  async () => {
    await assert.rejects(
      service('alice').createItem(
        'campus',
        {
          ...input,
          occurredAt:
            new Date('invalid'),
        }
      )
    )

    await assert.rejects(
      service('alice').createItem(
        'bad/path',
        input
      )
    )

    await assert.rejects(
      service('alice').listItems(
        'campus',
        {
          pageSize: 101,
        }
      )
    )

    await assert.rejects(
      service('alice').listItems(
        'campus',
        {
          pageSize: 1.5,
        }
      )
    )

    await assert.rejects(
      service('bob').submitClaim(
        'campus',
        'item',
        '  '
      )
    )
  }
)

test(
  'claim evidence is private to the claimant and report author',
  async () => {
    const itemId =
      await service('alice').createItem(
        'campus',
        input
      )

    await service(
      'bob'
    ).submitClaim(
      'campus',
      itemId,
      'There is a red notebook inside.'
    )

    assert.equal(
      (
        await service(
          'bob'
        ).getMyClaim(
          'campus',
          itemId
        )
      )?.status,
      'pending'
    )

    assert.equal(
      (
        await service(
          'alice'
        ).listClaims(
          'campus',
          itemId
        )
      ).length,
      1
    )

    await assertFails(
      getDoc(
        claim(
          db('carol'),
          itemId
        )
      )
    )

    await assertFails(
      service('carol').listClaims(
        'campus',
        itemId
      )
    )

    await assertFails(
      service('bob').listClaims(
        'campus',
        itemId
      )
    )

    await assertFails(
      getDoc(
        claim(
          db('outsider'),
          itemId
        )
      )
    )
  }
)

test(
  'self-claims, forged claims, duplicate claims, and claims on missing reports are denied',
  async () => {
    const itemId =
      await service('alice').createItem(
        'campus',
        input
      )

    await assertFails(
      service('alice').submitClaim(
        'campus',
        itemId,
        'Mine'
      )
    )

    await assertFails(
      service('bob').submitClaim(
        'campus',
        'missing',
        'Mine'
      )
    )

    await assertFails(
      setDoc(
        claim(
          db('carol'),
          itemId
        ),
        {
          message: 'Forged',
          status: 'pending',
          createdAt:
            serverTimestamp(),
          updatedAt:
            serverTimestamp(),
        }
      )
    )

    await service(
      'bob'
    ).submitClaim(
      'campus',
      itemId,
      'Mine'
    )

    await assertFails(
      service('bob').submitClaim(
        'campus',
        itemId,
        'Replacement'
      )
    )

    await assertFails(
      updateDoc(
        claim(
          db('bob'),
          itemId
        ),
        {
          message: 'Changed',
          updatedAt:
            serverTimestamp(),
        }
      )
    )
  }
)

test(
  'claimants can withdraw and authors can reject, but neither can reverse the decision',
  async () => {
    const itemId =
      await service('alice').createItem(
        'campus',
        input
      )

    await service(
      'bob'
    ).submitClaim(
      'campus',
      itemId,
      'Mine'
    )

    await service(
      'carol'
    ).submitClaim(
      'campus',
      itemId,
      'Mine'
    )

    await assertFails(
      service('carol').rejectClaim(
        'campus',
        itemId,
        'bob'
      )
    )

    await service(
      'bob'
    ).withdrawClaim(
      'campus',
      itemId
    )

    await service(
      'alice'
    ).rejectClaim(
      'campus',
      itemId,
      'carol'
    )

    assert.equal(
      (
        await service(
          'bob'
        ).getMyClaim(
          'campus',
          itemId
        )
      )?.status,
      'withdrawn'
    )

    assert.equal(
      (
        await service(
          'carol'
        ).getMyClaim(
          'campus',
          itemId
        )
      )?.status,
      'rejected'
    )

    await assert.rejects(
      service('alice').acceptClaim(
        'campus',
        itemId,
        'bob'
      )
    )

    await assertFails(
      service('carol').submitClaim(
        'campus',
        itemId,
        'Retry'
      )
    )
  }
)

test(
  'acceptance atomically resolves the report and locks subsequent edits',
  async () => {
    const itemId =
      await service('alice').createItem(
        'campus',
        input
      )

    await service(
      'bob'
    ).submitClaim(
      'campus',
      itemId,
      'Mine'
    )

    await service(
      'alice'
    ).acceptClaim(
      'campus',
      itemId,
      'bob'
    )

    const item =
      await service('alice').getItem(
        'campus',
        itemId
      )

    assert.equal(
      item?.status,
      'resolved'
    )

    assert.equal(
      item?.acceptedClaimId,
      'bob'
    )

    assert.equal(
      (
        await service(
          'bob'
        ).getMyClaim(
          'campus',
          itemId
        )
      )?.status,
      'accepted'
    )

    await assertFails(
      service('alice').archiveItem(
        'campus',
        itemId
      )
    )

    await assertFails(
      service('alice').updateItem(
        'campus',
        itemId,
        input
      )
    )

    await assertFails(
      service('bob').withdrawClaim(
        'campus',
        itemId
      )
    )
  }
)

test(
  'rules reject partial approval writes and attempts by a claimant to resolve an item',
  async () => {
    const itemId =
      await service('alice').createItem(
        'campus',
        input
      )

    await service(
      'bob'
    ).submitClaim(
      'campus',
      itemId,
      'Mine'
    )

    await assertFails(
      updateDoc(
        claim(
          db('alice'),
          itemId
        ),
        {
          status: 'accepted',
          updatedAt:
            serverTimestamp(),
        }
      )
    )

    await assertFails(
      updateDoc(
        report(
          db('alice'),
          itemId
        ),
        {
          status: 'resolved',
          acceptedClaimId:
            'bob',
          updatedAt:
            serverTimestamp(),
        }
      )
    )

    const database =
      db('bob')

    const batch =
      writeBatch(database)

    batch.update(
      report(
        database,
        itemId
      ),
      {
        status: 'resolved',
        acceptedClaimId:
          'bob',
        updatedAt:
          serverTimestamp(),
      }
    )

    batch.update(
      claim(
        database,
        itemId
      ),
      {
        status: 'accepted',
        updatedAt:
          serverTimestamp(),
      }
    )

    await assertFails(
      batch.commit()
    )
  }
)

test(
  'concurrent approvals result in exactly one accepted claim',
  async () => {
    const itemId =
      await service('alice').createItem(
        'campus',
        input
      )

    await service(
      'bob'
    ).submitClaim(
      'campus',
      itemId,
      'Mine'
    )

    await service(
      'carol'
    ).submitClaim(
      'campus',
      itemId,
      'Mine'
    )

    const results =
      await Promise.allSettled([
        service(
          'alice'
        ).acceptClaim(
          'campus',
          itemId,
          'bob'
        ),

        service(
          'alice'
        ).acceptClaim(
          'campus',
          itemId,
          'carol'
        ),
      ])

    assert.equal(
      results.filter(
        result =>
          result.status ===
          'fulfilled'
      ).length,
      1
    )

    const claims =
      await service(
        'alice'
      ).listClaims(
        'campus',
        itemId
      )

    const accepted =
      claims.filter(
        current =>
          current.status ===
          'accepted'
      )

    assert.equal(
      accepted.length,
      1
    )

    assert.equal(
      (
        await service(
          'alice'
        ).getItem(
          'campus',
          itemId
        )
      )?.acceptedClaimId,
      accepted[0].id
    )
  }
)

test(
  'revoking membership immediately blocks further report and claim access',
  async () => {
    const itemId =
      await service('alice').createItem(
        'campus',
        input
      )

    await service(
      'bob'
    ).submitClaim(
      'campus',
      itemId,
      'Mine'
    )

    await env.withSecurityRulesDisabled(
      async context => {
        await deleteDoc(
          doc(
            context.firestore() as unknown as Firestore,
            'organizations/campus/organization_members/bob'
          )
        )
      }
    )

    await assertFails(
      service('bob').getItem(
        'campus',
        itemId
      )
    )

    await assertFails(
      service('bob').getMyClaim(
        'campus',
        itemId
      )
    )

    await assertFails(
      service('bob').withdrawClaim(
        'campus',
        itemId
      )
    )
  }
)
test('post organization lookup and creation use the new organization hierarchy', async () => {
  const { createPostService } = await import('../lostnfound-website/src/services/posts.ts')
  await env.withSecurityRulesDisabled(async context => {
    const database = context.firestore() as unknown as Firestore
    await setDoc(doc(database, 'organizations/campus'), { organization_name: 'Campus' })
    await setDoc(doc(database, 'organizations/campus/organization_members/alice'), { user_id: 'alice', active: true })
    await setDoc(doc(database, 'organizations/campus/organization_members/bob'), { user_id: 'bob', active: false })
    await setDoc(doc(database, 'organizations/campus/organization_members/carol'), { user_id: 'carol', active: false, banned: true })
  })
  const posts = createPostService(db('alice'), 'alice')
  assert.deepEqual(await posts.listOrganizations(), [{ id: 'campus', name: 'Campus' }])
  assert.equal((await service('alice').getMyOrganization())?.id, 'campus')
  assert.equal(await service('bob').getMyOrganization(), null)
  assert.equal(await service('carol').getMyOrganization(), null)
  assert.deepEqual(await createPostService(db('bob'), 'bob').listOrganizations(), [])
  assert.deepEqual(await createPostService(db('carol'), 'carol').listOrganizations(), [])
  for (const type of ['lost', 'found'] as const) {
    const postId = await posts.createPost('campus', { ...input, type, title: '  Blue backpack  ' }, type)
    const snapshot = await getDoc(doc(db('alice'), 'organizations/campus/posts', postId))
    assert.equal(snapshot.data()?.post_title, 'Blue backpack')
    assert.equal(snapshot.data()?.item_type, type)
    assert.equal(snapshot.data()?.author_id, 'alice')
    assert.equal(snapshot.data()?.resolved, false)
    assert.deepEqual(snapshot.data()?.item_images, [])
    assert.ok(snapshot.data()?.creation_date instanceof Timestamp)
  }
  for (const uid of ['bob', 'carol', 'outsider']) {
    await assertFails(createPostService(db(uid), uid).createPost('campus', input, uid))
    await assertFails(getDoc(doc(db(uid), 'organizations/campus/posts/found')))
  }
  await assertFails(posts.createPost('other-campus', input, 'forbidden'))
  await assertFails(getDocs(collection(db('alice'), 'organizations/campus/organization_members')))
  await assertFails(setDoc(doc(db('outsider'), 'organizations/campus/organization_members/outsider'), { user_id: 'outsider', active: true }))
  const valid = (await getDoc(doc(db('alice'), 'organizations/campus/posts/found'))).data()!
  const invalid = [
    { author_id: 'bob' }, { resolved: true }, { post_title: ' ' },
    { post_body: 'x'.repeat(2001) }, { item_location: '' }, { item_type: 'sale' },
    { item_category: 'invalid' }, { item_images: ['https://example.com/image.png'] },
    { occurred_at: Timestamp.fromMillis(Date.now() + 86400000) }, { unexpected: true },
  ]
  for (const [i, change] of invalid.entries()) {
    await assertFails(setDoc(doc(db('alice'), 'organizations/campus/posts', `bad-${i}`), {
      ...valid, creation_date: serverTimestamp(), ...change,
    }))
  }
  await updateDoc(doc(db('alice'), 'organizations/campus/posts/found'), { resolved: true })
  assert.equal((await getDoc(doc(db('alice'), 'organizations/campus/posts/found'))).data()?.resolved, true)
  const anonymous = env.unauthenticatedContext().firestore() as unknown as Firestore
  await assertFails(getDoc(doc(anonymous, 'organizations/campus/posts/found')))
})

test('profiles persist privately, share only a name/photo, and cannot grant privileges', async () => {
  const { createProfileService, emptyProfile } = await import('../lostnfound-website/src/services/profiles.ts')
  const alice = createProfileService(db('alice'), 'alice')
  assert.equal(await alice.getProfile(), null)
  await alice.saveProfile({ ...emptyProfile, displayName: '  Alice Demo  ', bio: 'A private biography', school: 'Campus', workplace: 'Library', location: 'New York' })
  assert.equal((await alice.getProfile())?.displayName, 'Alice Demo')
  assert.equal((await alice.getProfile())?.school, 'Campus')
  const publicData = (await getDoc(doc(db('bob'), 'public_profiles/alice'))).data()!
  assert.deepEqual(Object.keys(publicData).sort(), ['displayName', 'photoURL', 'updatedAt'])
  assert.equal(publicData.displayName, 'Alice Demo')
  await assertFails(getDoc(doc(db('bob'), 'profiles/alice')))
  await assertFails(createProfileService(db('bob'), 'alice').saveProfile({ ...emptyProfile, displayName: 'Forged identity' }))
  await assertFails(getDocs(collection(db('alice'), 'profiles')))
  await assertFails(getDocs(collection(db('alice'), 'public_profiles')))
  const directory = await getDocs(query(collection(db('alice'), 'public_profiles'), limit(100)))
  assert.equal(directory.docs[0].data().displayName, 'Alice Demo')
  assert.deepEqual(Object.keys(directory.docs[0].data()).sort(), ['displayName', 'photoURL', 'updatedAt'])
  await assertFails(getDocs(query(collection(db('alice'), 'public_profiles'), limit(101))))
  const anonymous = env.unauthenticatedContext().firestore() as unknown as Firestore
  await assertFails(getDoc(doc(anonymous, 'public_profiles/alice')))
  await assertFails(getDocs(query(collection(anonymous, 'public_profiles'), limit(100))))
  await assertFails(getDoc(doc(anonymous, 'profiles/alice')))
  await assertFails(setDoc(doc(db('alice'), 'users/alice'), { role: 'ADMIN' }))
  const valid = { ...emptyProfile, displayName: 'Alice', updatedAt: serverTimestamp() }
  for (const change of [{ role: 'ADMIN' }, { bio: 'x'.repeat(501) }, { displayName: ' ' }, { photoURL: 'https://tracker.invalid/photo.jpg' }, { photoURL: 'data:image/svg+xml;base64,PHN2Zz4=' }, { photoURL: 'data:image/png;base64,' + 'A'.repeat(160000) }, { school: false }, { updatedAt: Timestamp.fromMillis(0) }]) {
    await assertFails(setDoc(doc(db('alice'), 'profiles/alice'), { ...valid, ...change }))
  }
  await assertFails(setDoc(doc(db('alice'), 'public_profiles/alice'), { displayName: 'Alice', photoURL: '', email: 'alice@example.test', updatedAt: serverTimestamp() }))
  await alice.saveProfile({ ...emptyProfile, displayName: 'Alice', photoURL: 'data:image/png;base64,aGVsbG8=' })
  await alice.saveProfile({ ...emptyProfile, displayName: 'Alice', photoURL: '' })
  assert.equal((await alice.getProfile())?.photoURL, '')
  assert.equal((await getDoc(doc(db('bob'), 'public_profiles/alice'))).data()?.photoURL, '')
})

test('search includes older posts and paginated public names while respecting organization access', async () => {
  const { loadSearchData, filterSearchResults } = await import('../lostnfound-website/src/services/search.ts')
  await env.withSecurityRulesDisabled(async (context) => {
    const database = context.firestore() as unknown as Firestore
    const batch = writeBatch(database)
    for (let i = 0; i < 102; i++) {
      batch.set(doc(database, 'public_profiles', `person-${String(i).padStart(3, '0')}`), {
        displayName: i === 101 ? 'Zoë Explorer' : `Member ${i}`, photoURL: '', updatedAt: Timestamp.now(),
      })
    }
    for (const org of ['campus', 'other-campus']) {
      for (let i = 0; i < 26; i++) {
        batch.set(doc(database, 'organizations', org, 'posts', `post-${i}`), {
          author_id: i === 25 ? 'person-101' : 'alice', creation_date: Timestamp.fromMillis(Date.now() - i * 1000),
          resolved: false, post_title: i === 25 ? 'Vintage headphones' : 'Backpack', post_body: 'Left by the study desks.',
          item_category: 'electronics', item_type: 'found', item_location: 'Library', occurred_at: Timestamp.now(),
        })
      }
    }
    await batch.commit()
  })
  const result = await loadSearchData(db('alice'), 'alice')
  assert.equal(result.users.length, 102)
  assert.equal(result.posts.length, 26)
  assert.deepEqual(result.organizations.map((org) => org.id), ['campus'])
  assert.ok(result.posts.every((post) => post.organizationId === 'campus'))
  assert.deepEqual(Object.keys(result.users[0]).sort(), ['displayName', 'id', 'photoURL'])
  assert.equal(filterSearchResults(result, '  ZOE  explorer ').users[0]?.id, 'person-101')
  assert.equal(filterSearchResults(result, 'HEADPHONES library').posts[0]?.id, 'post-25')
  assert.equal(filterSearchResults(result, 'CAMPUS').organizations.length, 1)
  assert.equal(filterSearchResults(result, 'not present anywhere').posts.length, 0)
  const shared = filterSearchResults(result, '', 'person-101')
  assert.equal(shared.posts.length, 1)
  assert.equal(shared.users.length, 0)
  assert.equal(shared.organizations.length, 0)
  const emptyMember = await loadSearchData(db('new-user'), 'new-user')
  assert.equal(emptyMember.posts.length, 0)
  assert.equal(emptyMember.organizations.length, 0)
  assert.equal(emptyMember.users.length, 102)
  const controller = new AbortController()
  controller.abort()
  await assert.rejects(loadSearchData(db('alice'), 'alice', controller.signal), { name: 'AbortError' })
})

test('post history filters by owner, paginates, counts, and only authors can resolve', async () => {
  const { createPostService } = await import('../lostnfound-website/src/services/posts.ts')
  const alice = createPostService(db('alice'), 'alice')
  const bob = createPostService(db('bob'), 'bob')
  for (let i = 0; i < 25; i++) await alice.createPost('campus', input, `alice-post-${i}`)
  await bob.createPost('campus', input, 'bob-post')
  const first = await alice.listPosts({ id: 'campus', name: 'Campus' }, true)
  assert.equal(first.posts.length, 24)
  assert.ok(first.posts.every(post => post.author_id === 'alice'))
  assert.ok(first.cursor)
  const next = await alice.listPosts({ id: 'campus', name: 'Campus' }, true, first.cursor)
  assert.equal(next.posts.length, 1)
  assert.equal(new Set([...first.posts, ...next.posts].map(post => post.id)).size, 25)
  assert.equal(next.cursor, undefined)
  await alice.setResolved('campus', 'alice-post-0', true)
  assert.deepEqual(await alice.getMyCounts('campus'), { total: 25, resolved: 1 })
  await assertFails(bob.setResolved('campus', 'alice-post-0', false))
  await assertFails(updateDoc(doc(db('alice'), 'organizations/campus/posts/alice-post-0'), { post_title: 'Forged title' }))
  await assertFails(updateDoc(doc(db('alice'), 'organizations/campus/posts/alice-post-0'), { author_id: 'bob' }))
  await assertFails(updateDoc(doc(db('alice'), 'organizations/campus/posts/alice-post-0'), { resolved: 'yes' }))
  await alice.setResolved('campus', 'alice-post-0', false)
  assert.deepEqual(await alice.getMyCounts('campus'), { total: 25, resolved: 0 })
  await assertFails(createPostService(db('outsider'), 'outsider').listPosts({ id: 'campus', name: 'Campus' }))
})

test('item conversations are private, immutable, and messages cannot impersonate another sender', async () => {
  const { createPostService } = await import('../lostnfound-website/src/services/posts.ts')
  const { createMessageService } = await import('../lostnfound-website/src/services/messages.ts')
  const posts = createPostService(db('alice'), 'alice')
  await posts.createPost('campus', input, 'chat-item')
  const post = (await posts.getPost('campus', 'chat-item'))!
  const bob = createMessageService(db('bob'), 'bob')
  const alice = createMessageService(db('alice'), 'alice')
  const conversationId = await bob.startConversation(post)
  assert.equal(await bob.startConversation(post), conversationId)
  const conversationRef = (uid: string) => doc(db(uid), 'user_messages', conversationId)
  assert.ok((await getDoc(conversationRef('alice'))).exists())
  assert.ok((await getDoc(conversationRef('bob'))).exists())
  await assertFails(getDoc(conversationRef('carol')))
  await assertFails(getDocs(collection(db('carol'), 'user_messages')))
  assert.equal((await getDocs(query(collection(db('bob'), 'user_messages'), where('messenger_id', '==', 'bob')))).size, 1)
  assert.equal((await getDocs(query(collection(db('alice'), 'user_messages'), where('poster_id', '==', 'alice')))).size, 1)
  await assertFails(updateDoc(conversationRef('bob'), { poster_id: 'carol' }))
  await assertFails(deleteDoc(conversationRef('bob')))
  await bob.sendMessage(conversationId, 'I can describe this backpack.', 'message-one')
  await bob.sendMessage(conversationId, 'I can describe this backpack.', 'message-one')
  await alice.sendMessage(conversationId, 'Great! What is inside?', 'message-two')
  const messages = (uid: string) => collection(conversationRef(uid), 'messages')
  assert.equal((await getDocs(messages('alice'))).size, 2)
  await assertFails(getDocs(messages('carol')))
  await assertFails(createMessageService(db('carol'), 'carol').sendMessage(conversationId, 'Intruder', 'message-three'))
  await assertFails(setDoc(doc(messages('bob'), 'forged'), { sender_id: 'alice', text: 'Impersonation', sent_at: serverTimestamp() }))
  for (const change of [{ text: ' ' }, { text: 'x'.repeat(5001) }, { sent_at: Timestamp.fromMillis(0) }, { attachment: 'unvalidated' }]) {
    await assertFails(setDoc(doc(messages('bob'), 'invalid'), { sender_id: 'bob', text: 'Hello', sent_at: serverTimestamp(), ...change }))
  }
  await assertFails(updateDoc(doc(messages('bob'), 'message-one'), { text: 'Changed after sending' }))
  await assertFails(deleteDoc(doc(messages('bob'), 'message-one')))
  await assertFails(createMessageService(db('outsider'), 'outsider').startConversation(post))
  await assertFails(createMessageService(db('carol'), 'carol').startConversation({ ...post, author_id: 'bob' }))
  await posts.setResolved('campus', post.id, true)
  await assertFails(createMessageService(db('carol'), 'carol').startConversation(post))
  // Existing participants retain their conversation after the post is resolved.
  await alice.sendMessage(conversationId, 'Thanks for picking it up.', 'message-four')
  const anonymous = env.unauthenticatedContext().firestore() as unknown as Firestore
  await assertFails(getDoc(doc(anonymous, 'user_messages', conversationId)))
})

test('organization-managed locations rules enforce read permissions, deny client writes, and validate post location_id', async () => {
  await env.withSecurityRulesDisabled(async context => {
    const database = context.firestore() as unknown as Firestore
    await setDoc(doc(database, 'organizations/loc-org'), { organization_name: 'Location Org' })
    await setDoc(doc(database, 'organizations/loc-org/organization_members/loc-alice'), { user_id: 'loc-alice', active: true, role: 'Moderator' })
    await setDoc(doc(database, 'organizations/loc-org/organization_members/loc-bob'), { user_id: 'loc-bob', active: false })
    await setDoc(doc(database, 'organizations/loc-org/organization_members/loc-carol'), { user_id: 'loc-carol', active: true, banned: true })

    await setDoc(doc(database, 'organizations/loc-org/locations/library'), {
      name: 'Campus Library',
      normalized_name: 'campus library',
      active: true,
      created_by: 'loc-alice',
      creation_date: serverTimestamp(),
      updated_by: 'loc-alice',
      updated_at: serverTimestamp(),
    })
    await setDoc(doc(database, 'organizations/loc-org/locations/old-gym'), {
      name: 'Old Gymnasium',
      normalized_name: 'old gymnasium',
      active: false,
      created_by: 'loc-alice',
      creation_date: serverTimestamp(),
      updated_by: 'loc-alice',
      updated_at: serverTimestamp(),
    })
    await setDoc(doc(database, 'organizations/other-org'), { organization_name: 'Other Org' })
    await setDoc(doc(database, 'organizations/other-org/locations/other-loc'), {
      name: 'Other Campus Library',
      normalized_name: 'other campus library',
      active: true,
    })
  })

  const aliceLocation = await getDoc(doc(db('loc-alice'), 'organizations/loc-org/locations/library'))
  assert.equal(aliceLocation.exists(), true)
  assert.equal(aliceLocation.data()?.name, 'Campus Library')
  const aliceList = await getDocs(collection(db('loc-alice'), 'organizations/loc-org/locations'))
  assert.equal(aliceList.size, 2)

  await assertFails(getDoc(doc(db('loc-bob'), 'organizations/loc-org/locations/library')))
  await assertFails(getDocs(collection(db('loc-bob'), 'organizations/loc-org/locations')))
  await assertFails(getDoc(doc(db('loc-carol'), 'organizations/loc-org/locations/library')))
  await assertFails(getDocs(collection(db('loc-carol'), 'organizations/loc-org/locations')))
  await assertFails(getDoc(doc(db('outsider'), 'organizations/loc-org/locations/library')))
  await assertFails(getDocs(collection(db('outsider'), 'organizations/loc-org/locations')))
  const anonymous = env.unauthenticatedContext().firestore() as unknown as Firestore
  await assertFails(getDoc(doc(anonymous, 'organizations/loc-org/locations/library')))
  await assertFails(getDocs(collection(anonymous, 'organizations/loc-org/locations')))

  await assertFails(setDoc(doc(db('loc-alice'), 'organizations/loc-org/locations/new-loc'), {
    name: 'Hacker Room', active: true,
  }))
  await assertFails(updateDoc(doc(db('loc-alice'), 'organizations/loc-org/locations/library'), {
    active: false,
  }))
  await assertFails(deleteDoc(doc(db('loc-alice'), 'organizations/loc-org/locations/library')))

  await assertFails(getDoc(doc(db('loc-alice'), 'organizations/loc-org/location_names/campus library')))
  await assertFails(setDoc(doc(db('loc-alice'), 'organizations/loc-org/location_names/hacked'), { location_id: 'x' }))

  const basePost = {
    author_id: 'loc-alice',
    creation_date: serverTimestamp(),
    resolved: false,
    post_title: 'Found Keys',
    post_body: 'Found on a table',
    item_category: 'keys',
    item_images: [],
    item_type: 'found',
    item_location: 'Campus Library',
    occurred_at: Timestamp.now(),
  }

  await assertSucceeds(setDoc(doc(db('loc-alice'), 'organizations/loc-org/posts/post-no-loc'), basePost))

  await assertSucceeds(setDoc(doc(db('loc-alice'), 'organizations/loc-org/posts/post-valid-loc'), {
    ...basePost,
    creation_date: serverTimestamp(),
    location_id: 'library',
  }))

  await assertFails(setDoc(doc(db('loc-alice'), 'organizations/loc-org/posts/post-bad-loc-1'), {
    ...basePost,
    creation_date: serverTimestamp(),
    location_id: 'does-not-exist',
  }))

  await assertFails(setDoc(doc(db('loc-alice'), 'organizations/loc-org/posts/post-bad-loc-2'), {
    ...basePost,
    creation_date: serverTimestamp(),
    location_id: 'other-loc',
  }))

  await assertFails(setDoc(doc(db('loc-alice'), 'organizations/loc-org/posts/post-bad-loc-3'), {
    ...basePost,
    creation_date: serverTimestamp(),
    item_location: 'Old Gymnasium',
    location_id: 'old-gym',
  }))

  await assertFails(setDoc(doc(db('loc-alice'), 'organizations/loc-org/posts/post-bad-loc-4'), {
    ...basePost,
    creation_date: serverTimestamp(),
    item_location: 'Different Name',
    location_id: 'library',
  }))
})
