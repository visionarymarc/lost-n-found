import { after, before, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  initializeTestEnvironment,
  assertFails,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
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
  await assertFails(updateDoc(doc(db('alice'), 'organizations/campus/posts/found'), { resolved: true }))
  const anonymous = env.unauthenticatedContext().firestore() as unknown as Firestore
  await assertFails(getDoc(doc(anonymous, 'organizations/campus/posts/found')))
})
